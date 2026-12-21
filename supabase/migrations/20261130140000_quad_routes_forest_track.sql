-- Quad tours are a forest track (owner, 2026-11-30): no "bekelė" in the route texts.
update public.quad_tour_routes
   set description = replace(description, 'pabėgimas į bekelę', 'pabėgimas į miško trasą'),
       long_description = replace(long_description, 'pajusti bekelę', 'pajusti miško trasą')
 where id = 'mini';

update public.quad_tour_routes
   set long_description = replace(long_description, 'patirti daugiau bekelės', 'patirti daugiau miško trasos')
 where id = 'midi';

update public.quad_tour_routes
   set long_description = replace(long_description, 'patirti įvairesnę bekelę', 'patirti įvairesnę miško trasą')
 where id = 'maxi';
