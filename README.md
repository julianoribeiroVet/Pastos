# Manejo de pastos

Retiros, pastos, entradas, saídas e transferências de gado por categoria.

- **Instalável** no celular e no computador e **funciona sem internet**: cada lançamento é gravado no aparelho e sobe quando o sinal volta.
- **Nuvem:** Supabase, projeto Gestão em Pecuária, tabelas com prefixo `mp_`. O login é o mesmo da Gestão de Lotes IATF; o acesso a este app é liberado à parte.
- **Acesso por retiro** conferido no banco (RLS), não só na tela.

## Acessos

Só o Administrador libera, em Configurações. Cada acesso tem os retiros e as permissões marcadas:

- **Ver:** rebanho, histórico dos pastos, livro de movimentos, UA e lotação, avisos.
- **Lançar (celular e computador):** Movimentação de pastos, Movimentar de Retiros, nascimento, refugo de cocho, volta do confinamento, morte, venda, confinamento, corrigir quantidade.
- **Só no computador:** saldo inicial, mudar categoria, cadastrar retiro e pasto, incluir e excluir categoria (só o Administrador, salvo autorização), editar e excluir movimentos.

Retiros e lançamentos são travados no banco. As permissões de ver escolhem o que a tela mostra.

## Arquivos

- `engine.js` regras de saldo, ocupação, descanso e lotação
- `sync.js` dados no aparelho, fila de envio e Supabase
- `app.js` telas
- `config.js` endereço e chave pública da nuvem
- `sw.js` abre sem internet: **aumente `VERSAO` a cada mudança publicada**
- `codigo-fonte/supabase/` tabelas e regras de segurança, na ordem dos números
