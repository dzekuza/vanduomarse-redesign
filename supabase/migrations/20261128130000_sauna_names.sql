-- Sauna names as the owner uses them everywhere, and the wood-fired sauna's capacity (2026-11-28): "Lietuviška malkinė pirtis" and
-- "Panoraminė elektrinė pirtis". Data only; ids stay (bookings, prices and CIONGO packages point at them).
update public.saunas
   set name = 'Lietuviška malkinė pirtis',
       description = 'Tradicinė lietuviška pirtis, kūrenama malkomis, su krosnimi GROM 80 ir plačiais plautais pirtininkams'
 where id = 'pirtis-marse';

update public.saunas
   set name = 'Panoraminė elektrinė pirtis',
       description = 'Moderni pirtis su panoraminiu vaizdu į vandenį ir elektrine krosnele HUUM HIVE'
 where id = 'suomiska-sauna';

-- The wood-fired sauna takes 25 guests (owner confirmed 2026-11-28); the panoramic one stays at 20.
update public.saunas set max_party = 25 where id = 'pirtis-marse';
