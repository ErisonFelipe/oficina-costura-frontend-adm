// ===== USUÁRIO =====
export type UserRole = 'ADMIN' | 'MANAGER' | 'VIEWER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active?: boolean;
  lastLogin?: string | null;
  createdAt?: string;
}

// ===== AUTENTICAÇÃO =====
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  message: string;
  data: {
    accessToken: string;
    user: User;
  };
}

export interface RefreshResponse {
  message: string;
  data: {
    accessToken: string;
    user: User;
  };
}

// ===== ORÇAMENTOS =====
export type QuoteStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Quote {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  service: string | null;
  message: string;
  status: QuoteStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuoteStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  cancelled: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedQuotes {
  data: Quote[];
  pagination: Pagination;
}

export interface ListQuotesParams {
  status?: QuoteStatus;
  search?: string;
  page?: number;
  limit?: number;
}

// ===== API =====
export interface ApiError {
  error: string;
  details?: Record<string, string[]>;
  message?: string;
}

// ===== ROMANEIOS =====
export interface GradeItem {
  cor: string;
  tamanho?: string;
  quantidade: number;
}

export interface RomaneioRisco {
  cobrar: boolean;
  valorMetro: number; // R$ por metro
  metros: number;
  valorTotal: number; // valorMetro × metros (calculado na API)
}

export interface RomaneioCobranca {
  valorUnitario: number; // valor unitário do corte (por peça)
  valorCorte?: number; // total do corte (ausente em romaneios antigos)
  risco?: RomaneioRisco; // impressão de risco (opcional)
  valorTotal: number; // TOTAL GERAL = corte + risco
  observacao?: string;
}

/** Cobrança enviada para a API (o total geral é recalculado no servidor). */
export interface RomaneioCobrancaPayload {
  valorUnitario: number;
  valorCorte: number;
  risco: Pick<RomaneioRisco, 'cobrar' | 'valorMetro' | 'metros'>;
  observacao?: string;
}

export type RomaneioStatus = 'RECEBIDO' | 'EM_CORTE' | 'PRONTO' | 'ENTREGUE';
export type PagamentoStatus = 'A_RECEBER' | 'PARCIAL' | 'PAGO';

export interface Romaneio {
  id: string;
  numero: string;
  cliente: string;
  clientId: string | null; 
  client?: {                   // ← novo
    id: string;
    name: string;
    phone: string;
    email: string | null;
  } | null;
  data: string;
  produto: string;
  referencia: string | null;
  tipoTecido: string | null;
  quantidadeRolos: number | null;
  quantidadeFolhas: number | null;
  quantidadeEncaixados: string | null;
  quantidadePecas: number;
  quantidadeVolumes: number | null;
  cortadorResponsavel: string | null;
  conferidoPor: string | null;
  grade: GradeItem[];
  cobranca: RomaneioCobranca;
  observacoes: string | null;
  status: RomaneioStatus;
  statusEm: string;
  pagamentoStatus: PagamentoStatus;
  valorPago: number;
  vencimento: string | null; // YYYY-MM-DD
  pagoEm: string | null; // YYYY-MM-DD
  formaPagamento: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Registro de pagamento: valorPago é o TOTAL já pago, não o incremento. */
export interface UpdatePagamentoPayload {
  valorPago?: number;
  quitar?: boolean;
  pagoEm?: string | null;
  vencimento?: string | null;
  formaPagamento?: string | null;
}

export interface RecebivelRomaneio {
  id: string;
  numero: string;
  cliente: string;
  data: string;
  produto: string;
  quantidadePecas: number;
  valorPago: number;
  vencimento: string | null;
  pagamentoStatus: PagamentoStatus;
  status: RomaneioStatus;
  total: number;
  saldo: number;
  vencido: boolean;
  diasAtraso: number;
}

export interface RecebivelCliente {
  chave: string;
  cliente: string;
  clientId: string | null;
  phone: string | null;
  totalAberto: number;
  totalVencido: number;
  romaneios: RecebivelRomaneio[];
}

export interface RecebiveisData {
  hoje: string;
  resumo: {
    totalAberto: number;
    totalVencido: number;
    romaneiosAbertos: number;
    romaneiosVencidos: number;
    clientes: number;
  };
  clientes: RecebivelCliente[];
}

export interface CreateRomaneioPayload {
  clientId?: string | null; // vínculo com o cadastro de clientes
  cliente: string;
  data: string;
  produto: string;
  referencia?: string;
  tipoTecido?: string;
  quantidadeRolos?: number;
  quantidadeFolhas?: number;
  quantidadeEncaixados?: string;
  quantidadePecas: number;
  quantidadeVolumes?: number;
  cortadorResponsavel?: string;
  conferidoPor?: string;
  grade: GradeItem[];
  cobranca: RomaneioCobrancaPayload;
  observacoes?: string;
  status?: RomaneioStatus;
  vencimento?: string | null;
}

export interface ListRomaneiosParams {
  search?: string;
  cliente?: string;
  status?: RomaneioStatus;
  pagamento?: PagamentoStatus | 'PENDENTE';
  vencidos?: boolean;
  page?: number;
  limit?: number;
}

export interface RomaneioStats {
  total: number;
  doAno: number;
  doMes: number;
  pecasTotal: number;
}

export interface PaginatedRomaneios {
  data: Romaneio[];
  pagination: Pagination;
}
// ===== CLIENTES =====
export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  document: string | null;
  address: string | null;
  notes: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    romaneios: number;
  };
}

export interface ClientSearchResult {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  document: string | null;
}

export interface CreateClientPayload {
  name: string;
  phone: string;
  email?: string;
  document?: string;
  address?: string;
  notes?: string;
}

export interface UpdateClientPayload extends Partial<CreateClientPayload> {
  active?: boolean;
}

export interface ListClientsParams {
  search?: string;
  active?: boolean;
  page?: number;
  limit?: number;
}

export interface PaginatedClients {
  data: Client[];
  pagination: Pagination;
}

// ===== REGISTRO =====
export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  message: string;
  data: {
    user: {
      id: string;
      name: string;
      email: string;
      role: UserRole;
      createdAt: string;
    };
  };
}

// ===== DASHBOARD =====
export interface DashboardTotais {
  romaneios: number;
  faturamento: number;
  faturamentoCorte: number;
  faturamentoRisco: number;
  pecas: number;
  clientesAtendidos: number;
  ticketMedio: number;
  valorMedioPeca: number;
}

export interface DashboardMes {
  mes: string; // YYYY-MM
  romaneios: number;
  faturamento: number;
  faturamentoRisco: number;
  pecas: number;
  ticketMedio: number;
}

export interface DashboardData {
  periodo: { meses: number; inicio: string; fim: string };
  totais: DashboardTotais;
  periodoAnterior: DashboardTotais;
  variacao: {
    romaneios: number | null;
    faturamento: number | null;
    pecas: number | null;
    ticketMedio: number | null;
  };
  mesAtual: {
    mes: string;
    romaneios: number;
    faturamento: number;
    projecao: number;
    diaDoMes: number;
    diasNoMes: number;
    faturamentoMesPassado: number;
  };
  mensal: DashboardMes[];
  topClientes: {
    nome: string;
    clientId: string | null;
    romaneios: number;
    faturamento: number;
    pecas: number;
    ultimoRomaneio: string;
    participacao: number;
  }[];
  topProdutos: { produto: string; romaneios: number; pecas: number; faturamento: number }[];
  clientesSumidos: {
    nome: string;
    ultimoRomaneio: string;
    diasSemPedido: number;
    totalRomaneios: number;
  }[];
  orcamentosPendentes: number;
}
