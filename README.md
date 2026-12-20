# Orça MDF

Orçamentos de marcenaria para Android e iOS. O aplicativo usa Expo SDK 58, React Native, Expo Router, NativeWind, TypeScript e Supabase. Exige conexão e conta com vínculo administrativo a uma marcenaria.

## Instalação

Use Node 24 e npm. Na raiz do projeto, em PowerShell, execute

```powershell
npm.cmd ci --legacy-peer-deps
Copy-Item .env.example .env
```

Se já tiver um .env, edite-o sem sobrescrevê-lo. Preencha EXPO_PUBLIC_SUPABASE_URL com a URL HTTPS do projeto e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY com a chave publicável. Nunca inclua senha do banco, chave secreta ou service_role no app.

## Configurar o Supabase

1. Em um projeto de teste, execute os arquivos de [supabase/migrations](supabase/migrations) no SQL Editor em ordem de nome, uma vez cada. Também é possível aplicar pelo Supabase CLI com `supabase db push` em um projeto vinculado. Se já aplicou a primeira migration, execute apenas a segunda. Faça backup antes de atualizar uma instalação existente.
2. Habilite autenticação por e-mail e senha. Desabilite cadastros públicos e acesso anônimo se o projeto for exclusivo deste aplicativo. Crie um usuário confirmado em Authentication > Users e copie seu UUID.
3. Em Authentication > Email Templates > Reset Password, inclua `<p>Seu código de recuperação é {{ .Token }}</p>` no corpo. O usuário informa e-mail, toca em Esqueci a senha e digita o código e a nova senha no app. Configure SMTP e teste a entrega antes da operação.
4. Execute o SQL abaixo com o UUID e os nomes reais. O gatilho cria as configurações comerciais iniciais. Confira e ajuste os valores no aplicativo.

```sql
with nova as (
  insert into public.workshops(name) values ('NOME DA MARCENARIA') returning id
)
insert into public.profiles(id, workshop_id, name)
select 'UUID DO USUÁRIO'::uuid, id, 'NOME DO USUÁRIO' from nova;
```

Para adicionar outra pessoa ao mesmo estabelecimento, use o UUID da marcenaria existente.

```sql
insert into public.profiles(id, workshop_id, name)
values ('UUID DO USUÁRIO', 'UUID DA MARCENARIA', 'NOME DO USUÁRIO');
```

Cada conta pertence a uma marcenaria. As contas vinculadas compartilham permissões operacionais, inclusive edição de preços. Apenas a administração no banco gerencia vínculos. Uma conta sem perfil não recebe dados comerciais. Evite alterar o vínculo de um autor de orçamentos históricos.

### Migração da versão inicial

A segunda migration renomeia a antiga tabela de orçamentos anônimos para legacy_quotes e revoga o acesso do aplicativo. Falta uma identificação verificável do estabelecimento nesses registros. Preserve os usuários antigos até revisar os dados, pois a FK antiga usa exclusão em cascata. Não há importação automática do AsyncStorage ou da tabela antiga. Exporte os dados necessários antes de substituir a versão anterior nos aparelhos.

## Executar no celular

```powershell
npm.cmd start -- --clear
```

Use um cliente Expo compatível com o SDK 58 no Android ou iOS. Conecte computador e celular à mesma rede. Abra o QR do terminal no Expo Go pelo Android ou pela câmera no iOS. Para um cliente nativo próprio com o ambiente Android configurado, use `npx expo run:android --device`. Para iOS local use macOS, Xcode e `npx expo run:ios --device`.

Valide login, reabertura da sessão, recuperação de senha, cores clara e escura, teclado e navegação de retorno. Cadastre um MDF e uma fita. No início escolha Novo orçamento, informe o cliente e adicione peças. Selecione a origem, informe os cortes por unidade, marque os lados e revise. Confirme o salvamento e troque o status no detalhe. Confira a venda aprovada nas estatísticas. Repita com outra marcenaria para conferir o isolamento. O rascunho só existe em memória até o salvamento.

## Arquitetura e decisões

- `app/_layout.tsx` protege as rotas e `src/supabase.ts` persiste a sessão em fragmentos no SecureStore. O grupo privado contém quatro abas e telas secundárias. Estatísticas e configurações ficam no início.
- `src/ui.tsx` concentra componentes reutilizáveis. `src/data.tsx` carrega registros por páginas e atualiza ao voltar à tela. A busca filtra localmente os dados carregados. `src/customers.tsx` alerta sobre telefones repetidos sem proibir números compartilhados.
- `src/domain/pricing.ts` calcula com inteiros e BigInt. Dinheiro em centavos e porcentagens em pontos-base, com 100 equivalendo a 1%. Medidas em mm inteiros. O banco usa NUMERIC para valores. Arredondamento de meio centavo para cima por componente unitário. O adicional incide sobre o MDF arredondado. Multiplica-se a soma unitária pela quantidade e arredonda-se o desconto uma vez sobre o subtotal. A fita do cliente tem custo zero e mantém o padrão e os lados. Os cortes são sempre manuais.
- A função SQL `issue` consulta o perfil autenticado, bloqueia os parâmetros da marcenaria, verifica o limite e recalcula os valores com os catálogos ativos. Salva o cliente novo, orçamento e itens na mesma transação. A chave de solicitação evita repetição ao reenviar o mesmo rascunho. O total confirmado deve coincidir com o valor recalculado. Se variar, atualize os preços e revise.
- Preços, dados de contato, parâmetros e componentes ficam copiados no orçamento e nos itens. As FKs compostas e políticas RLS restringem o estabelecimento. Escritas financeiras diretas não são concedidas ao cliente. Somente o status pode ser atualizado. Sair de Aprovado limpa a data de aprovação. Uma nova aprovação usa a nova data. A função `sales` considera o total líquido das aprovações nas últimas 720 horas pelo relógio do banco.
- A primeira versão não calcula estoque, aproveitamento, recebimentos ou lucro.

## Verificação

```powershell
npm.cmd run check
npm.cmd run lint
npm.cmd test
npx.cmd expo install --check
npx.cmd expo export --platform android --platform ios
```

Os testes do domínio conferem os exemplos de R$ 66,00, R$ 106,00 e R$ 114,00 para duas peças. Os testes de banco usam PostgreSQL local via PGlite com papéis e auth.uid() de teste, executando as migrations reais. Eles não exercitam a rede, o serviço de e-mail, o PostgREST nem o armazenamento do dispositivo. A exportação produz bundles, sem assinatura de loja.

Referências técnicas do [Supabase sobre RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [modelos de e-mail](https://supabase.com/docs/guides/auth/auth-email-templates) e [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/).
