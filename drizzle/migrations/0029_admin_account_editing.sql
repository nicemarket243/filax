CREATE OR REPLACE FUNCTION public.admin_list_accounts_detail()
RETURNS TABLE(id uuid, user_id uuid, owner text, filax_id text, country text, name text, kind text, currency text, balance numeric, available_balance numeric, reserved_balance numeric, bank_account_number text, status text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Accès refusé'; END IF;
  RETURN QUERY SELECT a.id,a.user_id,trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')),p.filax_id,p.country,a.name,a.kind,a.currency,a.balance,a.available_balance,a.reserved_balance,a.bank_account_number,a.status,a.created_at
  FROM public.accounts a LEFT JOIN public.profiles p ON p.user_id=a.user_id ORDER BY p.filax_id,a.created_at;
END $$;

CREATE OR REPLACE FUNCTION public.admin_adjust_balance(_account uuid, _new_balance numeric, _reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE acc public.accounts; delta numeric; bucket text; txid uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Accès refusé'; END IF;
  IF _new_balance IS NULL OR _new_balance < 0 THEN RAISE EXCEPTION 'Solde invalide'; END IF;
  IF _reason IS NULL OR length(trim(_reason)) < 3 THEN RAISE EXCEPTION 'Motif obligatoire'; END IF;
  SELECT * INTO acc FROM public.accounts WHERE id=_account FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Compte introuvable'; END IF;
  delta := round(_new_balance,2) - acc.balance;
  IF delta = 0 THEN RETURN NULL; END IF;
  bucket := CASE WHEN acc.locked_until IS NOT NULL AND acc.locked_until>now() THEN 'reserved' ELSE 'available' END;
  IF bucket='available' AND acc.available_balance + delta < 0 THEN RAISE EXCEPTION 'Le disponible deviendrait négatif'; END IF;
  IF bucket='reserved' AND acc.reserved_balance + delta < 0 THEN RAISE EXCEPTION 'La réserve deviendrait négative'; END IF;
  UPDATE public.accounts SET balance=balance+delta,
    available_balance=available_balance+CASE WHEN bucket='available' THEN delta ELSE 0 END,
    reserved_balance=reserved_balance+CASE WHEN bucket='reserved' THEN delta ELSE 0 END
  WHERE id=_account;
  INSERT INTO public.transactions(user_id,account_id,type,amount,fee,method,label,status,confirmed_at)
  VALUES(acc.user_id,acc.id,'adjustment',delta,0,'filax','Ajustement administrateur — '||trim(_reason),'confirmed',now()) RETURNING id INTO txid;
  PERFORM public.post_journal(acc.user_id,txid,'admin_adjustment',jsonb_build_array(
    jsonb_build_object('ledger_account','equity:admin_adjustment','currency',acc.currency,'debit',CASE WHEN delta>0 THEN delta ELSE 0 END,'credit',CASE WHEN delta<0 THEN -delta ELSE 0 END),
    jsonb_build_object('ledger_account','account:'||acc.id::text||':'||bucket,'account_id',acc.id,'currency',acc.currency,'debit',CASE WHEN delta<0 THEN -delta ELSE 0 END,'credit',CASE WHEN delta>0 THEN delta ELSE 0 END)
  ),jsonb_build_object('adjusted_by',auth.uid(),'reason',trim(_reason)));
  PERFORM public.write_audit('balance_adjusted',_account::text,jsonb_build_object('from',acc.balance,'to',round(_new_balance,2),'reason',trim(_reason)));
  RETURN txid;
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_bank_account_number(_account uuid, _number text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE acc public.accounts; clean text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Accès refusé'; END IF;
  SELECT * INTO acc FROM public.accounts WHERE id=_account FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Compte introuvable'; END IF;
  IF acc.kind<>'main' THEN RAISE EXCEPTION 'Seuls les comptes principaux ont un numéro bancaire'; END IF;
  clean := nullif(regexp_replace(coalesce(_number,''),'\D','','g'),'');
  IF clean IS NOT NULL AND clean !~ '^[0-9]{12}$' THEN RAISE EXCEPTION 'Le numéro doit contenir 12 chiffres'; END IF;
  UPDATE public.accounts SET bank_account_number=clean WHERE id=_account;
  PERFORM public.write_audit('bank_number_set',_account::text,jsonb_build_object('set',clean IS NOT NULL));
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_country(_user uuid, _country text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Accès refusé'; END IF;
  IF _country IS NULL OR _country !~ '^[A-Z]{2}$' THEN RAISE EXCEPTION 'Code pays invalide'; END IF;
  UPDATE public.profiles SET country=_country WHERE user_id=_user;
  IF NOT FOUND THEN RAISE EXCEPTION 'Client introuvable'; END IF;
  PERFORM public.write_audit('country_set',_user::text,jsonb_build_object('country',_country));
END $$;

REVOKE EXECUTE ON FUNCTION public.admin_list_accounts_detail(), public.admin_adjust_balance(uuid,numeric,text), public.admin_set_bank_account_number(uuid,text), public.admin_set_country(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_accounts_detail(), public.admin_adjust_balance(uuid,numeric,text), public.admin_set_bank_account_number(uuid,text), public.admin_set_country(uuid,text) TO authenticated, service_role;