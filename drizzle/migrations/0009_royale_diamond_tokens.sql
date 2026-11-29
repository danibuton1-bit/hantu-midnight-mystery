ALTER TABLE public.profiles ADD COLUMN royale_tokens jsonb NOT NULL DEFAULT '{"alker":0,"qilay":0,"safa":0}'::jsonb;
CREATE OR REPLACE FUNCTION public.get_my_royale(p_id uuid,p_kode text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.profiles;
BEGIN SELECT * INTO r FROM public.profiles WHERE id=p_id AND kode_id=p_kode; IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF; RETURN jsonb_build_object('tokens',r.royale_tokens); END $$;
CREATE OR REPLACE FUNCTION public.spin_royale(p_id uuid,p_kode text,p_banner text,p_count integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.profiles; cost int; i int; roll float; prize text; amt int; tok int; results jsonb:='[]'::jsonb; owned text[];
BEGIN
IF p_banner IS NULL OR p_banner NOT IN ('alker','qilay','safa') OR p_count IS NULL OR p_count NOT IN (1,5) THEN RAISE EXCEPTION 'Putaran tidak valid'; END IF;
SELECT * INTO r FROM public.profiles WHERE id=p_id AND kode_id=p_kode FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
cost:=CASE WHEN p_count=1 THEN 9 ELSE 39 END;
IF r.diamond<cost THEN RAISE EXCEPTION 'Diamond tidak cukup'; END IF;
owned:=r.koleksi; tok:=COALESCE((r.royale_tokens->>p_banner)::int,0);
FOR i IN 1..p_count LOOP
roll:=random(); amt:=0;
IF roll<0.02 AND NOT(p_banner=ANY(owned)) THEN prize:=p_banner; owned:=array_append(owned,prize);
ELSE prize:='token'; amt:=CASE WHEN roll<0.05 THEN 10 WHEN roll<0.15 THEN 5 WHEN roll<0.35 THEN 3 WHEN roll<0.65 THEN 2 ELSE 1 END; tok:=tok+amt; END IF;
results:=results||jsonb_build_array(jsonb_build_object('prize',prize,'amount',amt));
END LOOP;
UPDATE public.profiles SET diamond=diamond-cost,koleksi=owned,royale_tokens=jsonb_set(royale_tokens,ARRAY[p_banner],to_jsonb(tok)) WHERE id=p_id;
RETURN jsonb_build_object('results',results,'tokens',tok,'cost',cost);
END $$;
CREATE OR REPLACE FUNCTION public.redeem_royale(p_id uuid,p_kode text,p_banner text,p_reward text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.profiles; cost int; prize text; tok int;
BEGIN
IF p_banner IS NULL OR p_banner NOT IN ('alker','qilay','safa') OR p_reward IS NULL OR p_reward NOT IN ('frame','character') THEN RAISE EXCEPTION 'Penukaran tidak valid'; END IF;
SELECT * INTO r FROM public.profiles WHERE id=p_id AND kode_id=p_kode FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
cost:=CASE WHEN p_reward='frame' THEN 100 ELSE 200 END;
prize:=CASE WHEN p_reward='character' THEN p_banner WHEN p_banner='alker' THEN 'bingkai-lentera' WHEN p_banner='qilay' THEN 'bingkai-bayang' ELSE 'bingkai-darah' END;
IF prize=ANY(r.koleksi) THEN RAISE EXCEPTION 'Hadiah sudah dimiliki'; END IF;
tok:=COALESCE((r.royale_tokens->>p_banner)::int,0); IF tok<cost THEN RAISE EXCEPTION 'Token tidak cukup'; END IF;
UPDATE public.profiles SET royale_tokens=jsonb_set(royale_tokens,ARRAY[p_banner],to_jsonb(tok-cost)),koleksi=array_append(koleksi,prize) WHERE id=p_id;
RETURN jsonb_build_object('prize',prize,'amount',0,'tokens',tok-cost);
END $$;
CREATE OR REPLACE FUNCTION public.spin_pusaka(p_id uuid,p_kode text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.profiles; roll float:=random(); prize text; amt int:=0;
BEGIN
SELECT * INTO r FROM public.profiles WHERE id=p_id AND kode_id=p_kode FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
IF r.koin<50 THEN RAISE EXCEPTION 'Koin tidak cukup'; END IF;
UPDATE public.profiles SET koin=koin-50 WHERE id=p_id;
IF roll<0.08 THEN prize:='bingkai-sesepuh'; ELSIF roll<0.22 THEN prize:='bingkai-bayang'; ELSIF roll<0.40 THEN prize:='bingkai-lentera'; ELSIF roll<0.60 THEN prize:='bingkai-darah'; ELSIF roll<0.80 THEN prize:='xp'; amt:=150; ELSE prize:='koin'; amt:=20; END IF;
IF prize LIKE 'bingkai-%' THEN IF prize=ANY(r.koleksi) THEN prize:='koin'; amt:=60; ELSE UPDATE public.profiles SET koleksi=array_append(koleksi,prize) WHERE id=p_id; END IF; END IF;
IF prize='koin' THEN UPDATE public.profiles SET koin=koin+amt WHERE id=p_id; END IF;
IF prize='xp' THEN UPDATE public.profiles SET xp=xp+amt WHERE id=p_id; END IF;
RETURN jsonb_build_object('prize',prize,'amount',amt); END $$;
REVOKE ALL ON FUNCTION public.get_my_royale(uuid,text),public.spin_royale(uuid,text,text,integer),public.redeem_royale(uuid,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_royale(uuid,text),public.spin_royale(uuid,text,text,integer),public.redeem_royale(uuid,text,text,text) TO anon,authenticated;
