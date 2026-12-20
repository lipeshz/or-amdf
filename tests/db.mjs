import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
test("PostgreSQL • transação, RLS, preços, datas e vendas", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const exec = (sql) => db.exec(sql);
  const one = async (sql) => Object.values((await db.query(sql)).rows[0])[0];
  await exec(`create role anon; create role authenticated;
 create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
 grant usage on schema auth to authenticated;`);
  const dir = "supabase/migrations/";
  for (const f of readdirSync(dir).sort())
    await exec(readFileSync(dir + f, "utf8"));
  const user = async (name) => {
    const uid = crypto.randomUUID();
    await exec(`reset role;insert into auth.users values('${uid}');
 insert into workshops(name) values('${name}');
 insert into profiles(id,workshop_id,name) select '${uid}',id,'teste' from workshops where name='${name}';
 set role authenticated;set app.uid='${uid}';`);
    return uid;
  };
  const a = await user("A");
  const m = await one(
    "insert into mdf_materials(name,thickness,rate) values('TX',15,4000) returning id",
  );
  const b = await one(
    "insert into edge_bands(name,rate) values('TX',500) returning id",
  );
  const item = {
    material: m,
    band: b,
    length: 800,
    width: 500,
    qty: 2,
    cuts: 4,
    origin: "scrap",
    sides: "ABCD",
    supplied: false,
  };
  const req = crypto.randomUUID();
  const issue = (id = req, d = 1000, total = 9540, items = [item]) =>
    one(
      `select issue('${id}','{"name":"Ana","phone":"123"}','${JSON.stringify(items)}',${d},${total})`,
    );
  const q = await issue();
  assert.equal(await issue(), q);
  assert.equal(Number(await one("select unit from quote_items")), 5300);
  assert.equal(Number(await one("select total from quotes")), 9540);
  const client = await one("select customer_id from quotes");
  assert.equal(await one("select count(*)::int from customers"), 1);
  await assert.rejects(issue(crypto.randomUUID(), 1100, 9434), /Desconto/);
  await assert.rejects(issue(crypto.randomUUID(), 0, 0), /Valores/);
  await assert.rejects(issue(crypto.randomUUID(), 0, 0, []));
  for (const bad of [
    { qty: 0 },
    { width: 0 },
    { cuts: -1 },
    { length: -1 },
    { qty: 1.1 },
    { band: null },
    { sides: "ABCA" },
    { origin: "invalid" },
  ])
    await assert.rejects(
      issue(crypto.randomUUID(), 0, 0, [item, { ...item, ...bad }]),
    );
  assert.equal(await one("select count(*)::int from quote_items"), 1);
  assert.equal(await one("select count(*)::int from customers"), 1);
  await exec("update mdf_materials set rate=5000,active=false");
  assert.equal(
    await one("select snapshot->'material'->'rate' from quote_items"),
    4000,
  );
  await assert.rejects(exec("delete from mdf_materials"));
  await assert.rejects(exec("update quotes set total=1"));
  const sales = async () => Number(await one("select sales()"));
  assert.equal(await sales(), 0);
  await exec("update quotes set status='Aprovado'");
  assert.equal(await sales(), 9540);
  await exec(
    "reset role; update quotes set approved_at=now()-interval '31 days';set role authenticated",
  );
  assert.equal(await sales(), 0);
  await exec("update quotes set status='Recusado'");
  assert.equal(await sales(), 0);
  await exec(
    "update quotes set status='Aprovado'; update mdf_materials set active=true,rate=4000",
  );
  await user("B");
  for (const table of [
    "customers",
    "quotes",
    "quote_items",
    "mdf_materials",
    "edge_bands",
  ])
    assert.equal(await one("select count(*)::int from " + table), 0);
  await assert.rejects(issue(), /no rows/);
  const own = await one(
    "insert into mdf_materials(name,thickness,rate) values('M',15,4000) returning id",
  );
  await assert.rejects(
    issue(crypto.randomUUID(), 1000, 9540, [{ ...item, material: own }]),
    /no rows/,
  );
  const local = { ...item, material: own, sides: "", band: null };
  await assert.rejects(
    one(
      `select issue(gen_random_uuid(),'{"id":"${client}"}','${JSON.stringify([local])}',0,8000)`,
    ),
    /no rows/,
  );
  await issue(crypto.randomUUID(), 0, 8000, [local]);
  await issue(crypto.randomUUID(), 0, 4000, [{ ...local, origin: "client" }]);
  await issue(crypto.randomUUID(), 0, 8800, [{ ...local, origin: "sheet" }]);
  await assert.rejects(exec("update profiles set name='x'"));
  await exec("update quotes set status='Recusado'");
  assert.equal(await sales(), 0);
  await exec("update quotes set status='Aprovado'");
  assert.equal(await sales(), 20800);
  await exec("set app.uid='" + a + "'");
  assert.equal(await sales(), 9540);
});
