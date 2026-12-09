import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload, FiLink, FiPaperclip } from 'react-icons/fi';
import { Modal } from './Modal';
import { api } from '../../lib/api';
import type { Romaneio } from '../../types';
import { buildRomaneioMessage, openWhatsApp } from '../../utils/whatsapp';
import { formatPhoneBR } from '../../utils/cliente';

interface Destinatario {
  name: string;
  phone: string;
}

interface EnviarRomaneioModalProps {
  isOpen: boolean;
  onClose: () => void;
  romaneio: Romaneio;
  destinatario: Destinatario | null;
}

/**
 * Envio do romaneio pelo WhatsApp, em duas etapas:
 *  1. Ao abrir: gera o PDF e o link público (pode levar alguns segundos).
 *  2. Botões: compartilhar com o PDF anexado (celular) ou abrir o WhatsApp
 *     com o link do PDF (computador).
 * Os botões chamam share/window.open direto no clique: se houvesse espera
 * entre o clique e a ação, o navegador bloquearia.
 */
export const EnviarRomaneioModal: React.FC<EnviarRomaneioModalProps> = ({
  isOpen,
  onClose,
  romaneio,
  destinatario,
}) => {
  const [preparando, setPreparando] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let ativo = true;
    setPreparando(true);
    setArquivo(null);
    setLink(null);

    Promise.allSettled([
      api.romaneios.downloadPdf(romaneio.id),
      api.romaneios.createPdfLink(romaneio.id),
    ]).then(([pdf, lnk]) => {
      if (!ativo) return;
      if (pdf.status === 'fulfilled') {
        setArquivo(
          new File([pdf.value], `romaneio-${romaneio.numero}.pdf`, { type: 'application/pdf' })
        );
      }
      if (lnk.status === 'fulfilled') {
        setLink({
          url: new URL(lnk.value.data.path, window.location.origin).toString(),
          expiresAt: lnk.value.data.expiresAt,
        });
      }
      if (pdf.status === 'rejected' && lnk.status === 'rejected') {
        toast.error('Não foi possível preparar o PDF. Tente novamente.');
      }
      setPreparando(false);
    });

    return () => {
      ativo = false;
    };
  }, [isOpen, romaneio.id, romaneio.numero]);

  const podeAnexar =
    !!arquivo &&
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [arquivo] });

  const dadosMensagem = {
    numero: romaneio.numero,
    cliente: romaneio.cliente,
    produto: romaneio.produto,
    data: romaneio.data,
    quantidadePecas: romaneio.quantidadePecas,
    cobranca: romaneio.cobranca,
  };

  const compartilharComAnexo = async () => {
    if (!arquivo) return;
    try {
      await navigator.share({
        files: [arquivo],
        title: `Romaneio ${romaneio.numero}`,
        text: buildRomaneioMessage(dadosMensagem, { anexo: true }),
      });
      onClose();
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        console.error('Erro ao compartilhar:', err);
        toast.error('Não foi possível compartilhar. Use o envio com link.');
      }
    }
  };

  const abrirComLink = () => {
    if (!destinatario) return;
    openWhatsApp(
      destinatario.phone,
      buildRomaneioMessage(dadosMensagem, link ? { url: link.url, expiresAt: link.expiresAt } : {})
    );
    onClose();
  };

  const baixar = () => {
    if (!arquivo) return;
    const url = URL.createObjectURL(arquivo);
    const a = document.createElement('a');
    a.href = url;
    a.download = arquivo.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Enviar romaneio ${romaneio.numero}`} size="sm">
      <div className="space-y-4">
        <div className="text-sm text-text-secondary">
          Para:{' '}
          <strong className="text-text-primary">{destinatario?.name ?? romaneio.cliente}</strong>
          {destinatario?.phone && <> · {formatPhoneBR(destinatario.phone)}</>}
        </div>

        {preparando ? (
          <div className="py-6 text-center text-sm text-text-light">Preparando PDF e link…</div>
        ) : (
          <div className="space-y-3">
            {podeAnexar && (
              <div>
                <button
                  type="button"
                  onClick={compartilharComAnexo}
                  className="btn btn-primary w-full justify-center"
                >
                  <FiPaperclip className="w-4 h-4" />
                  Compartilhar com PDF anexado
                </button>
                <p className="mt-1 text-xs text-text-light">
                  Escolha o WhatsApp e depois a conversa de {destinatario?.name ?? 'o cliente'}.
                </p>
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={abrirComLink}
                disabled={!destinatario}
                className="btn w-full justify-center text-white"
                style={{ backgroundColor: '#25D366' }}
              >
                <FiLink className="w-4 h-4" />
                {link ? 'Abrir WhatsApp com link do PDF' : 'Abrir WhatsApp (sem PDF)'}
              </button>
              <p className="mt-1 text-xs text-text-light">
                {link
                  ? `Abre a conversa já no número do cliente. Link válido até ${new Date(
                      link.expiresAt
                    ).toLocaleDateString('pt-BR')}.`
                  : 'Não foi possível gerar o link agora; anexe o PDF baixado na conversa.'}
              </p>
            </div>

            {!podeAnexar && arquivo && (
              <p className="text-xs text-text-light">
                Este navegador não anexa arquivos ao compartilhar (comum no computador). No
                celular, aparece a opção de mandar com o PDF anexado.
              </p>
            )}

            {arquivo && (
              <button
                type="button"
                onClick={baixar}
                className="btn btn-outline w-full justify-center text-sm"
              >
                <FiDownload className="w-4 h-4" />
                Baixar PDF
              </button>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
