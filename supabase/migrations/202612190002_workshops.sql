-- Legacy quotes have no verifiable workshop membership.
alter table public.quotes rename to legacy_quotes;
alter table public.legacy_quotes rename constraint quotes_pkey to legacy_quotes_pkey;
revoke all on public.legacy_quotes from authenticated, anon, public;
drop policy insert_own on public.legacy_quotes;
drop policy read_own on public.legacy_quotes;

create table public.workshops (
 id uuid primary key default gen_random_uuid(),
 name text not null check(trim(name)<>''),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.profiles (
 id uuid primary key references auth.users,
 workshop_id uuid not null references public.workshops,
 name text not null check(trim(name)<>''),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(workshop_id,id)
);
create function public.my_workshop() returns uuid language sql stable security invoker
 set search_path = '' as $$
 select workshop_id from public.profiles where id = auth.uid()
$$;
revoke all on function public.my_workshop() from public,anon;
grant execute on function public.my_workshop() to authenticated;

create function public.touch_row() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at := clock_timestamp(); return new; end $$;
create table public.customers (
 id uuid primary key default gen_random_uuid(),
 workshop_id uuid not null default public.my_workshop() references public.workshops,
 name text not null check(trim(name)<>''), phone text not null check(phone ~ '[0-9]'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(workshop_id,id)
);
create table public.mdf_materials (
 id uuid primary key default gen_random_uuid(),
 workshop_id uuid not null default public.my_workshop() references public.workshops,
 name text not null check(trim(name)<>''), thickness integer not null check(thickness>0),
 rate numeric(12,0) not null check(rate between 0 and 999999999999), active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(workshop_id,id)
);
create table public.edge_bands (
 id uuid primary key default gen_random_uuid(),
 workshop_id uuid not null default public.my_workshop() references public.workshops,
 name text not null check(trim(name)<>''), rate numeric(12,0) not null check(rate between 0 and 999999999999), active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(workshop_id,id)
);
create table public.pricing_settings (
 id uuid primary key default gen_random_uuid(),
 workshop_id uuid not null default public.my_workshop() references public.workshops,
 unique(workshop_id),
 cut numeric(12,0) not null default 500 check(cut between 0 and 999999999999),
 scrap numeric(12,0) not null default 2500 check(scrap between 0 and 999999999999),
 sheet numeric(12,0) not null default 5000 check(sheet between 0 and 999999999999),
 cap numeric(5,0) not null default 1000 check(cap between 0 and 10000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(workshop_id,id)
);
create table public.quotes (
 id uuid primary key default gen_random_uuid(),
 workshop_id uuid not null default public.my_workshop() references public.workshops,
 customer_id uuid not null, customer_name text not null, phone text not null,
 number bigint not null, unique(workshop_id,number),
 created_by uuid not null, request_id uuid not null, unique(workshop_id,request_id),
 status text not null default 'Pendente' check(status in ('Pendente','Aprovado','Recusado')),
 approved_at timestamptz, check((status='Aprovado')=(approved_at is not null)),
 settings jsonb not null, discount integer not null check(discount between 0 and 10000),
 subtotal numeric(16,0) not null default 0, reduction numeric(16,0) not null default 0,
 total numeric(16,0) not null default 0 check(total between 0 and 9007199254740991),
 foreign key(workshop_id,customer_id) references public.customers(workshop_id,id),
 foreign key(workshop_id,created_by) references public.profiles(workshop_id,id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(workshop_id,id)
);
create table public.quote_items (
 id uuid primary key default gen_random_uuid(),
 workshop_id uuid not null default public.my_workshop() references public.workshops,
 quote_id uuid not null, position integer not null, unique(quote_id,position),
 material_id uuid not null, band_id uuid, snapshot jsonb not null,
 unit numeric(16,0) not null, amount numeric(16,0) not null,
 foreign key(workshop_id,quote_id) references public.quotes(workshop_id,id),
 foreign key(workshop_id,material_id) references public.mdf_materials(workshop_id,id),
 foreign key(workshop_id,band_id) references public.edge_bands(workshop_id,id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(workshop_id,id)
);
create index customer_lookup on public.customers(workshop_id,lower(name));
create index quote_dates on public.quotes(workshop_id,created_at desc);
create index customer_history on public.quotes(workshop_id,customer_id);
create index approval_dates on public.quotes(workshop_id,approved_at) where status='Aprovado';
create index material_usage on public.quote_items(workshop_id,material_id);
create index band_usage on public.quote_items(workshop_id,band_id);

alter table public.profiles enable row level security;
revoke all on public.profiles from anon,authenticated,public;
grant select on public.profiles to authenticated;
create trigger touch before update on public.profiles for each row execute function public.touch_row();
create policy membership on public.profiles for all to authenticated
 using (id=(select auth.uid()));
alter table public.workshops enable row level security;
revoke all on public.workshops from anon,authenticated,public;
grant select on public.workshops to authenticated;
create trigger touch before update on public.workshops for each row execute function public.touch_row();
create policy membership on public.workshops for all to authenticated
 using (id=(select public.my_workshop()));
alter table public.pricing_settings enable row level security;
revoke all on public.pricing_settings from anon,authenticated,public;
grant select on public.pricing_settings to authenticated;
create trigger touch before update on public.pricing_settings for each row execute function public.touch_row();
create policy membership on public.pricing_settings for all to authenticated
 using (workshop_id=(select public.my_workshop()));
alter table public.customers enable row level security;
revoke all on public.customers from anon,authenticated,public;
grant select on public.customers to authenticated;
create trigger touch before update on public.customers for each row execute function public.touch_row();
create policy membership on public.customers for all to authenticated
 using (workshop_id=(select public.my_workshop()));
alter table public.mdf_materials enable row level security;
revoke all on public.mdf_materials from anon,authenticated,public;
grant select on public.mdf_materials to authenticated;
create trigger touch before update on public.mdf_materials for each row execute function public.touch_row();
create policy membership on public.mdf_materials for all to authenticated
 using (workshop_id=(select public.my_workshop()));
alter table public.edge_bands enable row level security;
revoke all on public.edge_bands from anon,authenticated,public;
grant select on public.edge_bands to authenticated;
create trigger touch before update on public.edge_bands for each row execute function public.touch_row();
create policy membership on public.edge_bands for all to authenticated
 using (workshop_id=(select public.my_workshop()));
alter table public.quotes enable row level security;
revoke all on public.quotes from anon,authenticated,public;
grant select on public.quotes to authenticated;
create trigger touch before update on public.quotes for each row execute function public.touch_row();
create policy membership on public.quotes for all to authenticated
 using (workshop_id=(select public.my_workshop()));
alter table public.quote_items enable row level security;
revoke all on public.quote_items from anon,authenticated,public;
grant select on public.quote_items to authenticated;
create trigger touch before update on public.quote_items for each row execute function public.touch_row();
create policy membership on public.quote_items for all to authenticated
 using (workshop_id=(select public.my_workshop()));
grant insert(id,name,phone),update(name,phone) on public.customers to authenticated;
grant insert(id,name,rate,active,thickness),update(name,rate,active,thickness),delete on public.mdf_materials to authenticated;
grant insert(id,name,rate,active),update(name,rate,active) on public.edge_bands to authenticated;
grant update(cut,scrap,sheet,cap) on public.pricing_settings to authenticated;
grant update(status) on public.quotes to authenticated;

create function public.init_settings() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.pricing_settings(workshop_id) values(new.id);
 return new;
end $$;
create trigger configure after insert on public.workshops for each row execute function public.init_settings();

create function public.mark_approval() returns trigger language plpgsql set search_path='' as $$
begin
 if new.status<>old.status then
   new.approved_at := case when new.status='Aprovado' then now() end;
 end if;
 return new;
end $$;
create trigger approval before update of status on public.quotes for each row execute function public.mark_approval();

create function public.sales() returns numeric language sql stable security invoker set search_path='' as $$
 select coalesce(sum(total),0) from public.quotes where status='Aprovado'
 and approved_at between now()-interval '720 hours' and now()
$$;
revoke all on function public.sales() from public,anon;
grant execute on function public.sales() to authenticated;

-- All rates and amounts are cents. Percentages use basis points.
create function public.issue(request_id_in uuid, client jsonb, pieces jsonb, discount_in integer, expected numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 w uuid; q uuid; c public.customers; s public.pricing_settings; m public.mdf_materials; b public.edge_bands;
 p jsonb; i integer:=0; l integer; h integer; qty integer; cuts integer;
 sides text; origin text; supplied boolean;
 base numeric; extra numeric; cutting numeric; tape numeric; meters numeric; u numeric;
 sub numeric:=0; off_amount numeric;
begin
 select workshop_id into strict w from public.profiles where id=auth.uid() for share;
 -- Serialize numbering and retries within this workshop.
 select * into strict s from public.pricing_settings where workshop_id=w for update;
 select id into q from public.quotes where workshop_id=w and request_id=request_id_in;
 if found then return q; end if;
 if discount_in is null or discount_in not between 0 and s.cap then raise exception 'Desconto inválido'; end if;
 if jsonb_typeof(pieces) is distinct from 'array' or jsonb_array_length(pieces)=0 then raise exception 'Adicione uma peça'; end if;
 if client->>'id' is null then
   insert into public.customers(workshop_id,name,phone) values(w,trim(client->>'name'),trim(client->>'phone')) returning * into c;
 else
   select * into strict c from public.customers where workshop_id=w and id=(client->>'id')::uuid for share;
 end if;
 insert into public.quotes(workshop_id,customer_id,customer_name,phone,number,created_by,request_id,settings,discount)
 values(w,c.id,c.name,c.phone,(select coalesce(max(number),0)+1 from public.quotes where workshop_id=w),
 auth.uid(),request_id_in,to_jsonb(s),discount_in) returning id into q;
 for p in select value from jsonb_array_elements(pieces) loop
   i:=i+1;
   l:=(p->>'length')::integer; h:=(p->>'width')::integer;
   qty:=(p->>'qty')::integer; cuts:=(p->>'cuts')::integer;
   origin:=p->>'origin'; sides:=p->>'sides'; supplied:=(p->>'supplied')::boolean;
   if (l>0 and h>0 and qty>0 and cuts>=0 and origin in ('client','scrap','sheet')
     and sides ~ '^A?B?C?D?$' and supplied is not null) is not true then raise exception 'Peça inválida'; end if;
   select * into strict m from public.mdf_materials where workshop_id=w and id=(p->>'material')::uuid and active for share;
   b:=null;
   if sides<>'' then
     select * into strict b from public.edge_bands where workshop_id=w and id=(p->>'band')::uuid and active for share;
   end if;
   meters:=(length(translate(sides,'CD',''))*l::numeric+length(translate(sides,'AB',''))*h::numeric)/1000;
   base:=case when origin='client' then 0 else round(l::numeric*h*m.rate/1000000) end;
   extra:=round(base*(case origin when 'scrap' then s.scrap when 'sheet' then s.sheet else 0 end)/10000);
   cutting:=cuts*s.cut;
   tape:=case when supplied then 0 else round(meters*coalesce(b.rate,0)) end;
   u:=base+extra+cutting+tape; sub:=sub+u*qty;
   insert into public.quote_items(workshop_id,quote_id,position,material_id,band_id,snapshot,unit,amount)
   values(w,q,i,m.id,b.id,jsonb_build_object('material',to_jsonb(m),'band',case when b.id is not null then to_jsonb(b) end,
   'length',l,'width',h,'qty',qty,'cuts',cuts,'origin',origin,'sides',sides,'supplied',supplied,
   'base',base,'extra',extra,'cutting',cutting,'tape',tape,'meters',meters,'area',l::numeric*h/1000000),u,u*qty);
 end loop;
 off_amount:=round(sub*discount_in/10000);
 if expected is distinct from sub-off_amount or sub>9007199254740991 then raise exception 'Valores alterados. Revise o orçamento.'; end if;
 update public.quotes set subtotal=sub,reduction=off_amount,total=sub-off_amount where id=q;
 return q;
end $$;
revoke all on function public.issue(uuid,jsonb,jsonb,integer,numeric) from public,anon;
grant execute on function public.issue(uuid,jsonb,jsonb,integer,numeric) to authenticated;
