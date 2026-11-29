ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS rp int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS xp int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS koin int NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS matches int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS wins int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS koleksi text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS bingkai text,
  ADD COLUMN IF NOT EXISTS last_award_at timestamptz;

CREATE OR REPLACE FUNCTION public.get_my_stats(p_id uuid, p_kode text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('rp', rp, 'xp', xp, 'koin', koin, 'matches', matches, 'wins', wins, 'koleksi', koleksi, 'bingkai', bingkai)
  FROM public.profiles WHERE id = p_id AND kode_id = p_kode;
$$;

CREATE OR REPLACE FUNCTION public.award_match(p_id uuid, p_kode text, p_won boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.profiles; d_rp int := CASE WHEN p_won THEN 30 ELSE 5 END;
  d_xp int := CASE WHEN p_won THEN 120 ELSE 60 END; d_k int := CASE WHEN p_won THEN 40 ELSE 15 END;
BEGIN
  SELECT * INTO r FROM public.profiles WHERE id = p_id AND kode_id = p_kode FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
  IF r.last_award_at IS NOT NULL AND r.last_award_at > now() - interval '60 seconds' THEN
    RETURN jsonb_build_object('skipped', true);
  END IF;
  UPDATE public.profiles SET rp = rp + d_rp, xp = xp + d_xp, koin = koin + d_k, matches = matches + 1,
    wins = wins + (CASE WHEN p_won THEN 1 ELSE 0 END), last_award_at = now() WHERE id = p_id;
  RETURN jsonb_build_object('rp', d_rp, 'xp', d_xp, 'koin', d_k);
END $$;

CREATE OR REPLACE FUNCTION public.spin_pusaka(p_id uuid, p_kode text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.profiles; roll float := random(); prize text; amt int := 0;
BEGIN
  SELECT * INTO r FROM public.profiles WHERE id = p_id AND kode_id = p_kode FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
  IF r.koin < 50 THEN RAISE EXCEPTION 'Koin tidak cukup'; END IF;
  UPDATE public.profiles SET koin = koin - 50 WHERE id = p_id;
  IF roll < 0.04 THEN prize := 'bingkai-sesepuh';
  ELSIF roll < 0.12 THEN prize := 'bingkai-bayang';
  ELSIF roll < 0.24 THEN prize := 'bingkai-lentera';
  ELSIF roll < 0.40 THEN prize := 'bingkai-darah';
  ELSIF roll < 0.60 THEN prize := 'koin'; amt := 80;
  ELSIF roll < 0.80 THEN prize := 'xp'; amt := 150;
  ELSE prize := 'koin'; amt := 20; END IF;
  IF prize LIKE 'bingkai-%' THEN
    IF prize = ANY(r.koleksi) THEN prize := 'koin'; amt := 60;
    ELSE UPDATE public.profiles SET koleksi = array_append(koleksi, prize) WHERE id = p_id; END IF;
  END IF;
  IF prize = 'koin' THEN UPDATE public.profiles SET koin = koin + amt WHERE id = p_id; END IF;
  IF prize = 'xp' THEN UPDATE public.profiles SET xp = xp + amt WHERE id = p_id; END IF;
  RETURN jsonb_build_object('prize', prize, 'amount', amt);
END $$;

CREATE OR REPLACE FUNCTION public.set_bingkai(p_id uuid, p_kode text, p_bingkai text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.profiles SET bingkai = p_bingkai
  WHERE id = p_id AND kode_id = p_kode AND (p_bingkai IS NULL OR p_bingkai = ANY(koleksi));
  RETURN FOUND;
END $$;

GRANT EXECUTE ON FUNCTION public.get_my_stats(uuid, text), public.award_match(uuid, text, boolean),
  public.spin_pusaka(uuid, text), public.set_bingkai(uuid, text, text) TO anon, authenticated;