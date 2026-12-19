-- Photos can be tagged with the city they were taken in, so a country with several cities keeps them apart.
alter table public.photos
  add column city text check (char_length(city) between 1 and 100);

create index photos_country_city_idx on public.photos (country_code, city);
