ALTER TABLE public.system_announcements ADD COLUMN reward_character text;

CREATE TABLE public.mail_reward_claims (
  announcement_id uuid NOT NULL REFERENCES public.system_announcements(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (announcement_id, profile_id)
);
GRANT ALL ON public.mail_reward_claims TO service_role;
ALTER TABLE public.mail_reward_claims ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.my_mail_claims(p_id uuid, p_kode text)
RETURNS TABLE(announcement_id uuid) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.me_ok(p_id, p_kode) THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
  RETURN QUERY SELECT c.announcement_id FROM public.mail_reward_claims c WHERE c.profile_id = p_id;
END $$;

CREATE OR REPLACE FUNCTION public.claim_mail_reward(p_id uuid, p_kode text, p_announcement uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.profiles; a public.system_announcements; inserted_count integer;
BEGIN
  SELECT * INTO r FROM public.profiles WHERE id = p_id AND kode_id = p_kode FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
  SELECT * INTO a FROM public.system_announcements WHERE id = p_announcement AND (recipient_id IS NULL OR recipient_id = p_id);
  IF NOT FOUND OR a.reward_character IS DISTINCT FROM 'raja_iblis' THEN RAISE EXCEPTION 'Hadiah tidak tersedia'; END IF;
  INSERT INTO public.mail_reward_claims(announcement_id, profile_id) VALUES(a.id, p_id) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  IF inserted_count = 0 THEN RETURN jsonb_build_object('character', 'raja_iblis', 'already_claimed', true); END IF;
  IF NOT ('raja_iblis' = ANY(r.koleksi)) THEN
    UPDATE public.profiles SET koleksi = array_append(koleksi, 'raja_iblis') WHERE id = p_id;
  END IF;
  RETURN jsonb_build_object('character', 'raja_iblis', 'already_claimed', false);
END $$;
REVOKE ALL ON FUNCTION public.my_mail_claims(uuid, text), public.claim_mail_reward(uuid, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_mail_claims(uuid, text), public.claim_mail_reward(uuid, text, uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.set_karakter(p_id uuid, p_kode text, p_karakter text)
RETURNS public.profiles LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.profiles;
BEGIN
  SELECT * INTO r FROM public.profiles WHERE id = p_id AND kode_id = p_kode FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
  IF p_karakter IN ('alker','qilay','safa','raja_iblis') THEN
    IF NOT (p_karakter = ANY(r.koleksi)) THEN RAISE EXCEPTION 'Karakter belum dimiliki'; END IF;
  ELSIF p_karakter NOT IN ('raka','aisyah','qila','nabila') THEN RAISE EXCEPTION 'Karakter tidak valid'; END IF;
  UPDATE public.profiles SET karakter_pilihan = p_karakter WHERE id = p_id RETURNING * INTO r;
  RETURN r;
END $$;

INSERT INTO public.system_announcements(id,title,body,category,sender_nama,reward_character)
VALUES ('adba96e3-16aa-4b15-b935-02fb7506bece','Hadiah Karakter Baru: Raja Iblis','Selamat! Raja Iblis hadir untuk pengujian perdana. Klaim gratis, lalu pakai karakter ini melalui Peti Karakter. Hadiah berlaku satu kali untuk setiap akun.','event','Hantu Malam','raja_iblis');