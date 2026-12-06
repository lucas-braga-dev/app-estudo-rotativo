import { useState } from 'react';
import { database } from '../storage/database';
import { clearWorkspace } from '../storage/workspace';
import Modal from './Modal';

export default function Help({ initialSyncEnabled, onChange, onDataCleared }: {
  initialSyncEnabled: boolean;
  onChange: () => Promise<void>;
  onDataCleared: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState('');

  async function clearData() {
    setClearing(true);
    setError('');
    try {
      await clearWorkspace(database);
      await onChange();
      setConfirming(false);
      onDataCleared();
    } catch {
      setError('Não foi possível apagar os dados locais. Tente novamente.');
    } finally {
      setClearing(false);
    }
  }

  return (
    <>
      <section className="page-heading" aria-labelledby="help-title">
        <h2 id="help-title">Ajuda</h2>
        <p className="muted">Consulte o passo a passo para organizar, registrar e reencontrar seus estudos.</p>
      </section>

      <div className="help-sections">
        <details className="help-section help-folder" open>
          <summary><h3 id="help-lists">1. Configure sua lista</h3></summary>
          <div className="help-folder-content">
            <ol>
              <li>Em <strong>Listas</strong>, crie uma lista e selecione-a como ativa.</li>
              <li>Abra a engrenagem para cadastrar ou reutilizar disciplinas de Humanas ou Exatas.</li>
              <li>Revise a ordem sugerida. Você pode mover itens ou reiniciar a rotação pelo primeiro.</li>
            </ol>
            <p>A disciplina marcada como <strong>Próxima</strong> é a vez atual. Concluir essa disciplina avança a rotação; estudar outra disciplina ou fazer uma sessão avulsa preserva a vez.</p>
          </div>
        </details>

        <details className="help-section help-folder">
          <summary><h3 id="help-start">2. Inicie uma sessão</h3></summary>
          <div className="help-folder-content">
            <ol>
              <li>No <strong>Início</strong>, use <strong>Iniciar sessão</strong> para abrir a disciplina sugerida.</li>
              <li>Escolha outra disciplina da lista, se necessário. Para uma avulsa, use o botão <strong>Avulsa</strong> ou digite um nome que não esteja na lista.</li>
              <li>Informe o tópico. O tipo pode ser escolhido agora ou na conclusão.</li>
            </ol>
            <p>A sessão fica salva neste navegador. Ao reabrir o app, retome o mesmo rascunho antes de iniciar outra sessão ou alterar listas.</p>
          </div>
        </details>

        <details className="help-section help-folder">
          <summary><h3 id="help-finish">3. Conclua e corrija o estudo</h3></summary>
          <div className="help-folder-content">
            <ol>
              <li>Selecione <strong>Teoria</strong> ou <strong>Prática</strong> e escreva notas opcionais de até 500 caracteres.</li>
              <li>Use <strong>Corrigir intervalo</strong> para registrar um estudo passado ou ajustar início e término.</li>
              <li>Confira as datas e use <strong>Concluir sessão</strong>. A duração é calculada pelo intervalo.</li>
            </ol>
            <p>Se o término parecer anterior ao início, confira se o estudo atravessou a meia-noite e informe a data seguinte no término.</p>
          </div>
        </details>

        <details className="help-section help-folder">
          <summary><h3 id="help-history">4. Encontre suas notas</h3></summary>
          <div className="help-folder-content">
            <ol>
              <li>No <strong>Início</strong>, role até o <strong>Histórico</strong>.</li>
              <li>Combine filtros por trecho do tópico, disciplina estudada e data de início.</li>
              <li>Abra o cartão da sessão para ver tipo, notas, horários e duração. Também é possível corrigir os horários nos detalhes.</li>
            </ol>
            <p>A faixa inferior usa as cores da lista e da disciplina. Sessões avulsas têm faixa cinza.</p>
          </div>
        </details>

        <details className="help-section help-folder">
          <summary><h3>Instalar o Estudo Rotativo</h3></summary>
          <div className="help-folder-content">
            <p>Abra o site com conexão no navegador em que você quer instalar o app.</p>
            <ul>
              <li><strong>Chrome no Android</strong> — No menu do Chrome, toque em <strong>Instalar app</strong> ou em <strong>Instalar e criar atalho</strong> e depois em <strong>Instalar</strong>.</li>
              <li><strong>Safari no iPhone ou iPad</strong> — Abra <strong>Compartilhar</strong>, toque em <strong>Adicionar à Tela de Início</strong>, ative <strong>Abrir como App da Web</strong> se essa opção aparecer e toque em <strong>Adicionar</strong>.</li>
              <li><strong>Chrome no computador</strong> — Use o ícone de instalação na barra de endereços ou abra o menu, escolha <strong>Transmitir, salvar e compartilhar</strong> e selecione <strong>Instalar página como app</strong>.</li>
              <li><strong>Edge no computador</strong> — Use o ícone de instalação na barra de endereços ou abra o menu e vá a <strong>Mais ferramentas</strong>, <strong>Aplicativos</strong> e <strong>Instale este site como um aplicativo</strong>.</li>
            </ul>
            <p>Depois de instalar, abra o Estudo Rotativo pelo ícone. Você também pode continuar usando o site pelo navegador.</p>
          </div>
        </details>

        <section className="help-section privacy" aria-labelledby="privacy-title">
          <h3 id="privacy-title">Privacidade e dados locais</h3>
          <p>Listas, disciplinas, sessões, tópicos e notas ficam no armazenamento IndexedDB deste navegador. {initialSyncEnabled
            ? 'A conta é opcional. Seus registros de estudo são enviados à conta se você confirmar o vínculo pelo Perfil.'
            : 'Este modo funciona sem conta e mantém seus registros de estudo no navegador.'}</p>
          <p>Depois da primeira visita com internet, os recursos da interface ficam em cache para uso offline. A hospedagem pode tratar dados técnicos de acesso necessários à segurança e ao diagnóstico. Não usamos anúncios nem ferramentas de análise de terceiros.</p>
          <p>Limpar os dados do site no navegador pode apagar seus estudos. Para solicitar informações sobre privacidade, escreva para <a href="mailto:asher.ren.dev@gmail.com">asher.ren.dev@gmail.com</a>.</p>
          <button className="danger" type="button" onClick={() => { setError(''); setConfirming(true); }}>
            Apagar meus dados locais
          </button>
        </section>
      </div>

      {confirming && (
        <Modal title="Apagar dados locais" onClose={() => { if (!clearing) setConfirming(false); }}>
          <div className="session-form">
            <p>Esta ação apaga definitivamente todas as listas, disciplinas, sessões e notas salvas neste navegador. {initialSyncEnabled
              ? 'Os registros já enviados à conta continuam armazenados nela.'
              : 'Não há cópia remota para recuperá-las.'}</p>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="danger" type="button" disabled={clearing} onClick={() => void clearData()}>
              {clearing ? 'Apagando…' : 'Apagar definitivamente'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
