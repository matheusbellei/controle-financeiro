-- Devolução de compra extraordinária também é extraordinária (abate da parte fora do orçamento).
-- Corrige devoluções já cadastradas. Pode rodar mais de uma vez.
update public.transactions d
   set extraordinario = true
  from public.transactions c
 where d.reembolso_de = c.id
   and c.extraordinario is true
   and c.extraordinario_cents is null
   and d.extraordinario is distinct from true;
