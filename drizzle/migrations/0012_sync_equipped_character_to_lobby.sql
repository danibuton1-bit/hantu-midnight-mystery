CREATE OR REPLACE FUNCTION public.set_karakter(p_id uuid, p_kode text, p_karakter text)
RETURNS public.profiles LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.profiles;
BEGIN
 SELECT * INTO r FROM public.profiles WHERE id = p_id AND kode_id = p_kode FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
 IF p_karakter IS NULL THEN RAISE EXCEPTION 'Karakter tidak valid'; END IF;
 IF p_karakter IN ('alker','qilay','safa','raja_iblis') THEN
  IF NOT (p_karakter = ANY(r.koleksi)) THEN RAISE EXCEPTION 'Karakter belum dimiliki'; END IF;
 ELSIF p_karakter NOT IN ('raka','aisyah','qila','nabila') THEN RAISE EXCEPTION 'Karakter tidak valid'; END IF;
 UPDATE public.profiles SET karakter_pilihan = p_karakter WHERE id = p_id RETURNING * INTO r;
 UPDATE public.players p SET karakter = p_karakter FROM public.rooms room
 WHERE p.profile_id = p_id AND p.room_code = room.code AND room.status = 'lobby';
 RETURN r;
END $$;