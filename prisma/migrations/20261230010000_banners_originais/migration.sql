ALTER TABLE Banner ADD COLUMN original BOOLEAN NOT NULL DEFAULT FALSE;

INSERT INTO Banner (id,slot,title,href,enabled,`rank`,seconds,mime,data,original)
SELECT presets.id,presets.slot,presets.title,presets.href,existing.slot IS NULL,presets.pos,5,'pending','',TRUE
FROM (
  SELECT 'original0' id,'inicio' slot,'Conforto, estilo e alegria em cada passo! Ver produtos' title,'/produtos' href,0 pos
  UNION ALL SELECT 'original1','inicio','Ver promoções','/promocoes',1
  UNION ALL SELECT 'original2','inicio','Ver coleção infantil','/infantil',2
  UNION ALL SELECT 'original3','meio','Confira nossas promoções especiais','/promocoes',0
  UNION ALL SELECT 'original4','fim','Descubra as ofertas da loja','/promocoes',0
) presets LEFT JOIN (SELECT DISTINCT slot FROM Banner WHERE enabled=TRUE) existing ON presets.slot=existing.slot;
