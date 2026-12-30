# Decisões pendentes do proprietário — V46

Somente o que depende do diretor. Decisões já aprovadas (progressão
fixa, 260/210 e 78/63, pedra 10%, Rage obrigatório, salão protegido,
idempotência permanente) não estão reabertas aqui.

## 1. Nome definitivo da masmorra
Hoje: `DUNGEON_CONFIG.name = null`, rótulo provisório "Nova masmorra
inicial", id interno `masmorra_inicial`, chefe `guardiao_cripta`
(compatibilidade de save), masmorra legada `cripta_lume` ainda gerável
para expedições antigas. O prompt V46 chama o lugar de "Cripta do
Lume", mas isso não foi registrado como nome definitivo aprovado.
- Opção A: aprovar "Cripta do Lume" como nome definitivo.
- Opção B: outro nome.
Consequência técnica: trocar só `DUNGEON_CONFIG.name`/rótulo e textos
que usam `provisionalLabel` em `js/app.js` (botão de entrada, log de
entrada/retorno, troca de andar, mensagem de vitória, "Cripta
concluída"); ids internos e saves NÃO mudam. Relatórios/testes antigos
mantêm o nome histórico.

## 2. Tabela de itens do Vigia (proposta, sem alteração aplicada)
Atual (provisória, `publishBlocked` em `js/boss.js`):
- Garantido: 1× Poção de Lume (preço 30).
- 50%: 1–2× Poção de Lume (quantidade média condicional 1,5).
- 30%: 1× Fruta da Penumbra (preço 15).
- Probabilidade de nenhum item adicional: 35% (0,5 × 0,7).
- Valor esperado dos itens: **57 moedas equivalentes** por vitória
  (30 + 0,5×1,5×30 + 0,3×15), igual na 1ª e nas posteriores
  (probabilidades nunca multiplicadas por 10/3).
- Pedra: 10% à parte, sem preço de loja (valor é o bebê da linhagem).
Leitura: na 1ª vitória, itens esperados = 27% do ouro (57/210); nas
posteriores, 90% do ouro (57/63) — a repetição paga proporcionalmente
mais em consumível do que em ouro. XP não é afetado.
- Opção A: aprovar a tabela como está.
- Opção B: reduzir o garantido nas repetições (exige regra nova sua).
- Opção C: trocar fruta por item de maior valor/raridade (definir item
  e chance).
Nada foi alterado; a tabela segue bloqueada para publicação.

## 3. Atributos da fase Rage
Hoje provisórios: HP ×1, ATK ×1,25, DEF ×1,1, SPD ×1 sobre o Normal
(68/14/5/12, nível 3). Aprovar ou definir multiplicadores definitivos.
Consequência: só `RAGE_STAT_MULT` em `js/boss.js` + testes.

## 4. Assets ambientais restantes do pack
Integrado na V46: só o piso de veios (salão). Pendentes de decisão:
plataforma/sarcófago isométrico como altar (exige colisão/footprint
novos no salão), parede com nicho como fundo norte, arco-portal e
portão selado (exigem mecânica/recorte de porta), escadaria isométrica
(fora da grade), folha-tileset (exige peças separadas nomeadas).
Detalhe e especificações do que falta: `INVENTARIO-ASSETS-V46.md` §2–3.
- Opção A: manter só o piso e pedir folhas ortogonais novas ao Gemini
  (autotile, coluna isolada, decor solto, chamas, ícones de mapa).
- Opção B: aprovar recorte/integração de alguma peça isométrica com o
  footprint que o diretor definir.

## 5. Arte própria de inimigos compartilhados
Gargulino usa o capuz com chifres (compartilhado com Brumim) e
Raposombra o cachorro de fogo (compartilhado com Cinzarel), declarados
no registro; olhudo usa o olho (lanterna legada aposentada). Arte
própria entra no fluxo de refação pixel, um personagem por vez, com
print de referência do diretor. Rage segue sem animação de derrota e
o turnaround Normal pixel segue incompleto (conhecidos).

## 6. Publicação no teste e teste no Motorola
A V46 está só em branch. Merge na main de teste, publicação e o
roteiro de teste no aparelho dependem de autorização expressa após a
auditoria. Sem isso, o endereço de teste segue servindo a v43.
