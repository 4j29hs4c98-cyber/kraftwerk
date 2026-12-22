-- Kraftwerk: Übungen eines Plantags ersetzen, ohne einen neuen Plan anzulegen.
-- create_plan erzeugt neue Tages-ids. Mitten im Training verlöre das laufende Workout
-- dadurch seinen Plantag. Diese Funktion behält den Tag und tauscht nur seine Übungen aus.
-- Übergeben wird immer der vollständige Stand des Tages: doppeltes Senden ändert nichts.
-- Eine leere Liste ist erlaubt (letzte Übung gelöscht).

create function public.set_plan_day_exercises(p_plan_day_id uuid, p_exercises jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_is_rest   boolean;
  v_is_active boolean;
  v_ex        jsonb;
begin
  if v_uid is null then
    raise exception 'set_plan_day_exercises: nicht angemeldet' using errcode = '42501';
  end if;

  if p_exercises is null or jsonb_typeof(p_exercises) <> 'array' then
    raise exception 'set_plan_day_exercises: p_exercises muss ein JSON-Array sein' using errcode = '22023';
  end if;
  if jsonb_array_length(p_exercises) > 15 then
    raise exception 'set_plan_day_exercises: höchstens 15 Übungen pro Tag' using errcode = '22023';
  end if;

  -- Sperrt den Tag, damit zwei Geräte ihn nicht gleichzeitig umbauen
  select d.is_rest, p.is_active
    into v_is_rest, v_is_active
    from public.plan_days d
    join public.plans p on p.id = d.plan_id and p.user_id = d.user_id
   where d.id = p_plan_day_id
     and d.user_id = v_uid
     for update of d;

  if not found then
    raise exception 'set_plan_day_exercises: Trainingstag nicht gefunden' using errcode = '22023';
  end if;
  if not v_is_active then
    raise exception 'set_plan_day_exercises: Dieser Plan ist nicht mehr aktiv' using errcode = '22023';
  end if;
  if v_is_rest then
    raise exception 'set_plan_day_exercises: Ruhetage dürfen keine Übungen haben' using errcode = '22023';
  end if;

  -- Prüfregeln wie in create_plan
  for v_ex in select value from jsonb_array_elements(p_exercises) loop
    if jsonb_typeof(v_ex) <> 'object'
       or jsonb_typeof(v_ex -> 'exercise_key') is distinct from 'string'
       or (v_ex ->> 'exercise_key') !~ '^(custom:)?[a-z0-9_]{1,60}$' then
      raise exception 'set_plan_day_exercises: exercise_key ungültig' using errcode = '22023';
    end if;
    if (v_ex ? 'display_name' and jsonb_typeof(v_ex -> 'display_name') not in ('string', 'null'))
       or (v_ex ? 'notes' and jsonb_typeof(v_ex -> 'notes') not in ('string', 'null')) then
      raise exception 'set_plan_day_exercises: display_name und notes müssen Text sein' using errcode = '22023';
    end if;
    if (v_ex ->> 'display_name') is not null
       and char_length(btrim(v_ex ->> 'display_name')) not between 1 and 80 then
      raise exception 'set_plan_day_exercises: display_name muss 1 bis 80 Zeichen lang sein' using errcode = '22023';
    end if;
    if (v_ex ->> 'exercise_key') like 'custom:%' and (v_ex ->> 'display_name') is null then
      raise exception 'set_plan_day_exercises: eigene Übungen (custom:) brauchen display_name' using errcode = '22023';
    end if;
    if char_length(coalesce(v_ex ->> 'notes', '')) > 300 then
      raise exception 'set_plan_day_exercises: notes darf höchstens 300 Zeichen lang sein' using errcode = '22023';
    end if;
    if jsonb_typeof(v_ex -> 'sets') is distinct from 'number'
       or jsonb_typeof(v_ex -> 'rep_min') is distinct from 'number'
       or jsonb_typeof(v_ex -> 'rep_max') is distinct from 'number'
       or jsonb_typeof(v_ex -> 'rest_seconds') is distinct from 'number'
       or (v_ex ? 'start_weight_kg' and jsonb_typeof(v_ex -> 'start_weight_kg') not in ('number', 'null')) then
      raise exception 'set_plan_day_exercises: sets, rep_min, rep_max, rest_seconds, start_weight_kg müssen Zahlen sein' using errcode = '22023';
    end if;
    if (v_ex ->> 'sets')::int not between 1 and 20
       or (v_ex ->> 'rep_min')::int not between 1 and 100
       or (v_ex ->> 'rep_max')::int not between 1 and 100
       or (v_ex ->> 'rep_min')::int > (v_ex ->> 'rep_max')::int
       or (v_ex ->> 'rest_seconds')::int not between 0 and 1800
       or coalesce((v_ex ->> 'start_weight_kg')::numeric, 0) not between 0 and 1000 then
      raise exception 'set_plan_day_exercises: sets 1-20, Wiederholungen 1-100, Pause 0-1800 s, Startgewicht 0-1000 kg' using errcode = '22023';
    end if;
  end loop;

  if (select count(distinct value ->> 'exercise_key') from jsonb_array_elements(p_exercises))
     <> jsonb_array_length(p_exercises) then
    raise exception 'set_plan_day_exercises: Übung doppelt vergeben' using errcode = '22023';
  end if;

  delete from public.plan_exercises
   where plan_day_id = p_plan_day_id
     and user_id = v_uid;

  insert into public.plan_exercises
    (plan_day_id, user_id, exercise_key, display_name, notes,
     position, sets, rep_min, rep_max, rest_seconds, start_weight_kg)
  select p_plan_day_id,
         v_uid,
         e.value ->> 'exercise_key',
         btrim(e.value ->> 'display_name'),
         nullif(e.value ->> 'notes', ''),
         (e.ord - 1)::int,
         (e.value ->> 'sets')::int,
         (e.value ->> 'rep_min')::int,
         (e.value ->> 'rep_max')::int,
         (e.value ->> 'rest_seconds')::int,
         (e.value ->> 'start_weight_kg')::numeric
    from jsonb_array_elements(p_exercises) with ordinality as e(value, ord);
end;
$$;

revoke execute on function public.set_plan_day_exercises(uuid, jsonb) from public, anon;
grant execute on function public.set_plan_day_exercises(uuid, jsonb) to authenticated;
