import { useAuth } from './useAuth';

/**
 * O que cada perfil pode fazer no painel (a API aplica as mesmas regras):
 * - Administrador: tudo, inclusive financeiro (dashboard em R$, A receber, pagamentos).
 * - Gerente:       opera romaneios, clientes e orçamentos, com o preço do romaneio,
 *                  mas sem financeiro e sem excluir nada.
 * - Visualizador:  só consulta, sem nenhum valor em R$; pode mudar o status de produção.
 */
export function usePermissoes() {
  const { user } = useAuth();
  const role = user?.role;
  const admin = role === 'ADMIN';
  const gerenteOuAdmin = admin || role === 'MANAGER';

  return {
    /** Dashboard em R$, A receber, pagamento do romaneio */
    verFinanceiro: admin,
    /** Preço/cobrança do romaneio e PDF (que tem os valores) */
    verCobranca: gerenteOuAdmin,
    /** Criar e editar romaneios, clientes e orçamentos; enviar ao cliente */
    editar: gerenteOuAdmin,
    /** Excluir romaneios, clientes e orçamentos */
    excluir: admin,
  };
}
