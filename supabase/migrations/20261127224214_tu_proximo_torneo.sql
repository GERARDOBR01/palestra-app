-- Tu próximo torneo (decisión 0021): el gym se acomoda a las semanas que faltan (packages/core/src/camp.ts).
-- Va en tu perfil, junto a tu próximo jiu jitsu: lo marcas tú en Tú > Tu plan, y null es «ninguno».
alter table public.profiles add column tournament_on date;
