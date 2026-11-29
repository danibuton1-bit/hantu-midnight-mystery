ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS diamond integer NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_topup integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.prime_level(p_total integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT LEAST(5, 1 + CEIL(GREATEST(p_total, 0) / 1000.0)::int);
$$;

-- personal mail: announcements with a recipient are private
ALTER TABLE public.system_announcements ADD COLUMN IF NOT EXISTS recipient_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE;
DROP POLICY IF EXISTS "announcements readable" ON public.system_announcements;
CREATE POLICY "announcements readable" ON public.system_announcements FOR SELECT TO anon, authenticated USING (recipient_id IS NULL);

CREATE OR REPLACE FUNCTION public.my_mail(p_id uuid, p_kode text)
RETURNS SETOF public.system_announcements LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_id AND kode_id = p_kode) THEN RETURN; END IF;
  RETURN QUERY SELECT * FROM public.system_announcements WHERE recipient_id = p_id ORDER BY created_at DESC LIMIT 50;
END $$;

CREATE TABLE public.topup_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount integer NOT NULL,
  proof text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
GRANT ALL ON public.topup_requests TO service_role;
ALTER TABLE public.topup_requests ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.request_topup(p_id uuid, p_kode text, p_target_kode text, p_amount integer, p_proof text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t uuid; rid uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_id AND kode_id = p_kode) THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
  IF p_amount IS NULL OR p_amount < 10 OR p_amount > 100000 THEN RAISE EXCEPTION 'Jumlah diamond 10 - 100000'; END IF;
  IF p_proof IS NULL OR p_proof NOT LIKE 'data:image/%' OR length(p_proof) > 600000 THEN RAISE EXCEPTION 'Bukti pembayaran tidak valid'; END IF;
  SELECT id INTO t FROM public.profiles WHERE kode_id = upper(trim(p_target_kode));
  IF t IS NULL THEN RAISE EXCEPTION 'ID tujuan tidak ditemukan'; END IF;
  IF (SELECT count(*) FROM public.topup_requests WHERE requester_id = p_id AND status = 'pending') >= 5 THEN RAISE EXCEPTION 'Terlalu banyak permintaan pending'; END IF;
  INSERT INTO public.topup_requests(requester_id, target_id, amount, proof) VALUES (p_id, t, p_amount, p_proof) RETURNING id INTO rid;
  RETURN rid;
END $$;

CREATE OR REPLACE FUNCTION public.my_topups(p_id uuid, p_kode text)
RETURNS TABLE(id uuid, amount integer, status text, created_at timestamptz, target_nama text, target_kode text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_id AND p.kode_id = p_kode) THEN RETURN; END IF;
  RETURN QUERY SELECT r.id, r.amount, r.status, r.created_at, p.nama, p.kode_id
    FROM public.topup_requests r JOIN public.profiles p ON p.id = r.target_id
    WHERE r.requester_id = p_id ORDER BY r.created_at DESC LIMIT 20;
END $$;

CREATE OR REPLACE FUNCTION public.admin_list_topups(p_id uuid, p_kode text)
RETURNS TABLE(id uuid, amount integer, status text, created_at timestamptz, proof text, requester_nama text, requester_kode text, target_nama text, target_kode text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin(p_id, p_kode) THEN RAISE EXCEPTION 'Khusus admin'; END IF;
  RETURN QUERY SELECT r.id, r.amount, r.status, r.created_at, r.proof, a.nama, a.kode_id, b.nama, b.kode_id
    FROM public.topup_requests r JOIN public.profiles a ON a.id = r.requester_id JOIN public.profiles b ON b.id = r.target_id
    ORDER BY (r.status = 'pending') DESC, r.created_at DESC LIMIT 60;
END $$;

CREATE OR REPLACE FUNCTION public.admin_decide_topup(p_id uuid, p_kode text, p_request uuid, p_approve boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.topup_requests;
BEGIN
  IF NOT public.is_admin(p_id, p_kode) THEN RAISE EXCEPTION 'Khusus admin'; END IF;
  SELECT * INTO r FROM public.topup_requests WHERE id = p_request FOR UPDATE;
  IF NOT FOUND OR r.status <> 'pending' THEN RAISE EXCEPTION 'Permintaan sudah diproses'; END IF;
  UPDATE public.topup_requests SET status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END, decided_at = now() WHERE id = p_request;
  IF p_approve THEN
    UPDATE public.profiles SET diamond = diamond + r.amount, total_topup = total_topup + r.amount WHERE id = r.target_id;
    INSERT INTO public.system_announcements(title, body, category, sender_nama, recipient_id)
      VALUES ('Transaksi Berhasil', 'Top up ' || r.amount || ' diamond telah berhasil masuk ke akunmu. Terima kasih!', 'update', 'Kasir Hantu Malam', r.target_id);
    IF r.requester_id <> r.target_id THEN
      INSERT INTO public.system_announcements(title, body, category, sender_nama, recipient_id)
        VALUES ('Transaksi Berhasil', 'Top up ' || r.amount || ' diamond untuk temanmu telah berhasil.', 'update', 'Kasir Hantu Malam', r.requester_id);
    END IF;
  ELSE
    INSERT INTO public.system_announcements(title, body, category, sender_nama, recipient_id)
      VALUES ('Top Up Ditolak', 'Permintaan top up ' || r.amount || ' diamond ditolak. Periksa bukti pembayaranmu lalu coba lagi.', 'info', 'Kasir Hantu Malam', r.requester_id);
  END IF;
END $$;

-- public prime levels (no private data) for badges on other players
CREATE OR REPLACE FUNCTION public.prime_of(p_ids uuid[])
RETURNS TABLE(id uuid, prime integer) LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, public.prime_level(p.total_topup) FROM public.profiles p WHERE p.id = ANY(p_ids);
$$;

CREATE OR REPLACE FUNCTION public.get_my_stats(p_id uuid, p_kode text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.profiles;
BEGIN
  SELECT * INTO r FROM public.profiles WHERE id = p_id AND kode_id = p_kode;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('rp', r.rp, 'xp', r.xp, 'koin', r.koin, 'matches', r.matches, 'wins', r.wins,
    'koleksi', to_jsonb(r.koleksi), 'bingkai', r.bingkai, 'diamond', r.diamond, 'total_topup', r.total_topup,
    'prime', public.prime_level(r.total_topup));
END $$;

CREATE OR REPLACE FUNCTION public.set_karakter(p_id uuid, p_kode text, p_karakter text)
RETURNS public.profiles LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.profiles;
BEGIN
  IF p_karakter IN ('alker','qilay','safa') THEN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_id AND kode_id = p_kode AND p_karakter = ANY(koleksi)) THEN RAISE EXCEPTION 'Karakter belum dimiliki'; END IF;
  ELSIF p_karakter NOT IN ('raka','aisyah','qila','nabila') THEN RAISE EXCEPTION 'Karakter tidak valid'; END IF;
  UPDATE public.profiles SET karakter_pilihan = p_karakter WHERE id = p_id AND kode_id = p_kode RETURNING * INTO r;
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.spin_pusaka(p_id uuid, p_kode text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.profiles; roll float := random(); prize text; amt int := 0;
BEGIN
  SELECT * INTO r FROM public.profiles WHERE id = p_id AND kode_id = p_kode FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
  IF r.koin < 50 THEN RAISE EXCEPTION 'Koin tidak cukup'; END IF;
  UPDATE public.profiles SET koin = koin - 50 WHERE id = p_id;
  IF roll < 0.02 THEN prize := 'alker';
  ELSIF roll < 0.04 THEN prize := 'qilay';
  ELSIF roll < 0.06 THEN prize := 'safa';
  ELSIF roll < 0.10 THEN prize := 'bingkai-sesepuh';
  ELSIF roll < 0.18 THEN prize := 'bingkai-bayang';
  ELSIF roll < 0.28 THEN prize := 'bingkai-lentera';
  ELSIF roll < 0.42 THEN prize := 'bingkai-darah';
  ELSIF roll < 0.60 THEN prize := 'koin'; amt := 80;
  ELSIF roll < 0.80 THEN prize := 'xp'; amt := 150;
  ELSE prize := 'koin'; amt := 20; END IF;
  IF prize LIKE 'bingkai-%' OR prize IN ('alker','qilay','safa') THEN
    IF prize = ANY(r.koleksi) THEN prize := 'koin'; amt := 60;
    ELSE UPDATE public.profiles SET koleksi = array_append(koleksi, prize) WHERE id = p_id; END IF;
  END IF;
  IF prize = 'koin' THEN UPDATE public.profiles SET koin = koin + amt WHERE id = p_id; END IF;
  IF prize = 'xp' THEN UPDATE public.profiles SET xp = xp + amt WHERE id = p_id; END IF;
  RETURN jsonb_build_object('prize', prize, 'amount', amt);
END $$;

GRANT EXECUTE ON FUNCTION public.my_mail(uuid, text), public.request_topup(uuid, text, text, integer, text),
  public.my_topups(uuid, text), public.admin_list_topups(uuid, text), public.admin_decide_topup(uuid, text, uuid, boolean),
  public.prime_of(uuid[]), public.prime_level(integer) TO anon, authenticated;