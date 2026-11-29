ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar text;

CREATE OR REPLACE FUNCTION public.create_profile(p_nama text, p_tanggal date, p_karakter text)
RETURNS public.profiles LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.profiles; base text; i int := 0;
BEGIN
  IF length(trim(p_nama)) < 2 OR length(p_nama) > 30 THEN RAISE EXCEPTION 'Nama tidak valid'; END IF;
  IF p_karakter NOT IN ('raka','aisyah','qila','nabila') THEN RAISE EXCEPTION 'Karakter tidak valid'; END IF;
  base := upper(regexp_replace(split_part(trim(p_nama),' ',1), '[^A-Za-z0-9]', '', 'g'));
  IF base = '' THEN base := 'PEMBURU'; END IF;
  base := left(base, 12);
  LOOP
    i := i + 1;
    BEGIN
      INSERT INTO public.profiles(nama, tanggal_lahir, username, kode_id, karakter_pilihan)
      VALUES (trim(p_nama), p_tanggal, base || '_' || lpad((floor(random()*10000))::int::text, 4, '0'),
              (100000 + floor(random()*900000))::int::text, p_karakter)
      RETURNING * INTO r;
      RETURN r;
    EXCEPTION WHEN unique_violation THEN
      IF i > 50 THEN RAISE; END IF;
    END;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.set_avatar(p_id uuid, p_kode text, p_data text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_data IS NOT NULL AND (length(p_data) > 200000 OR p_data NOT LIKE 'data:image/%') THEN RAISE EXCEPTION 'Foto tidak valid'; END IF;
  UPDATE public.profiles SET avatar = p_data WHERE id = p_id AND kode_id = p_kode;
  RETURN FOUND;
END $$;

GRANT EXECUTE ON FUNCTION public.set_avatar(uuid, text, text) TO anon, authenticated;