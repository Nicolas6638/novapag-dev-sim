import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { RawEvaluationResponse } from '../src/types/domain';

const mockRun = vi.fn<() => Promise<RawEvaluationResponse>>();

vi.mock('../src/runtime/pythonRunner', () => ({
  createPythonRunner: (opts: { onStatusChange?: (status: string) => void }) => ({
    init: async () => {
      opts.onStatusChange?.('ready');
    },
    run: mockRun,
    dispose: () => {},
  }),
}));

import App from '../src/App';

function revealDialogueLine() {
  const showAll = screen.queryByRole('button', { name: /Mostrar tudo/i });
  if (showAll) {
    fireEvent.click(showAll);
  }
}

async function startCampaignToChapter0(name = 'Marina') {
  render(<App />);
  expect(screen.getByText(/NovaPag:/i)).toBeInTheDocument();
  expect(screen.getByText(/Código em Produção/i)).toBeInTheDocument();

  const nameInput = screen.getByLabelText(/Nome do seu personagem/i);
  fireEvent.change(nameInput, { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: /Âmbar/i }));
  fireEvent.click(screen.getByRole('button', { name: /Começar Jornada/i }));

  expect(screen.getByText('CAPÍTULO 0')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Iniciar Capítulo/i }));

  // Advance the 3 opening Chapter 0 dialogue lines
  for (let i = 0; i < 3; i += 1) {
    revealDialogueLine();
    const nextBtn = screen.getByRole('button', {
      name: /Próximo|Abrir Academia de Lógica/i,
    });
    fireEvent.click(nextBtn);
  }

  expect(
    screen.getByRole('dialog', { name: /Academia de Lógica de Programação/i }),
  ).toBeInTheDocument();
}

async function startCampaignToOffice(name = 'Marina') {
  await startCampaignToChapter0(name);

  // Skip Chapter 0 warm-up to enter Chapter 1 (Estagiário)
  fireEvent.click(screen.getByRole('button', { name: /Pular para Estagiário/i }));

  expect(screen.getByText('CAPÍTULO 1')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Iniciar Capítulo/i }));

  // Advance the 3 opening Chapter 1 dialogue lines
  for (let i = 0; i < 3; i += 1) {
    revealDialogueLine();
    const nextBtn = screen.getByRole('button', { name: /Próximo|Vamos lá!/i });
    fireEvent.click(nextBtn);
  }

  expect(screen.getByLabelText(/Mapa 2D do escritório da NovaPag/i)).toBeInTheDocument();
  expect(screen.getByText(/Estagiário/i)).toBeInTheDocument();
  expect(screen.getByText(/Objetivo: Fale com Helena/i)).toBeInTheDocument();
}

beforeEach(() => {
  window.localStorage.clear();
  mockRun.mockReset();
  mockRun.mockResolvedValue({
    requestId: 'mock-pr',
    status: 'ok',
    stdout: '',
    stderr: '',
    tests: [
      { id: 'pub-1', label: 'Cupom BEMVINDO10 em compra simples', scenario: 'ok', hidden: false, passed: true, durationMs: 1 },
      { id: 'qa-1', label: 'Valor zero ou negativo', scenario: 'ok', hidden: true, passed: true, durationMs: 1 },
    ],
    findings: [],
    totalDurationMs: 2,
  });
});

describe('App RPG 2D integration flow', () => {
  it('runs Chapter 0 Logic Academy with reasoning gate, wrong feedback, Python check, HUD bar update, Tablet gate, and transition to Chapter 1', async () => {
    mockRun.mockResolvedValueOnce({
      requestId: 'mock-logic-1',
      status: 'ok',
      stdout: '',
      stderr: '',
      tests: [
        { id: 'l01-1', label: 'Compra simples (3 itens de R$ 10,50)', scenario: 'ok', hidden: false, passed: true, durationMs: 1 },
        { id: 'l01-2', label: 'Arredondamento de centavos', scenario: 'ok', hidden: false, passed: true, durationMs: 1 },
        { id: 'l01-3', label: 'Quantidade zero ou negativa retorna 0.0', scenario: 'ok', hidden: false, passed: true, durationMs: 1 },
      ],
      findings: [],
      totalDurationMs: 2,
    });

    await startCampaignToChapter0('Nicolas');

    // Etapa 2 must stay locked until Etapa 1 reasoning puzzle is solved
    expect(screen.queryByRole('button', { name: /Verificar Código/i })).not.toBeInTheDocument();

    // Pick wrong answer first -> feedback appears and Etapa 2 stays locked
    fireEvent.click(screen.getByRole('button', { name: /650/i }));
    expect(screen.getByText(/Por que não\?/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Verificar Código/i })).not.toBeInTheDocument();

    // Pick right answer -> Etapa 2 unlocks
    fireEvent.click(screen.getByRole('button', { name: /^A\s*160$/i }));
    expect(screen.getByText(/Raciocínio confirmado!/i)).toBeInTheDocument();

    const verifyBtn = await screen.findByRole('button', { name: /Verificar Código/i });
    await waitFor(() => expect(verifyBtn).toBeEnabled());
    fireEvent.click(verifyBtn);

    const logicDialog = screen.getByRole('dialog', {
      name: /Academia de Lógica de Programação/i,
    });
    expect(await within(logicDialog).findByText(/Fase L0-1 concluída!/i)).toBeInTheDocument();
    expect(within(logicDialog).getByText(/Lógica 1\/6/i)).toBeInTheDocument();

    // Back to office -> HUD shows CAP. 0, Trainee, and Lógica 1/6
    fireEvent.click(screen.getByRole('button', { name: /Voltar ao Escritório/i }));
    expect(screen.getByText(/CAP\. 0/i)).toBeInTheDocument();
    expect(screen.getByText(/Trainee/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Lógica 1\/6/i })).toBeInTheDocument();

    // Tablet shows Chapter 0 lock banner and Sprint 1 ticket disabled
    fireEvent.click(screen.getByRole('button', { name: /^Tablet$/i }));
    expect(screen.getByText(/Capítulo 0 em andamento \(1\/6\)/i)).toBeInTheDocument();
    expect(screen.getByText('NP-101').closest('button')).toBeDisabled();

    // Open Logic Academy from Tablet and skip to Chapter 1
    fireEvent.click(screen.getByRole('button', { name: /Ir para Academia de Lógica/i }));
    fireEvent.click(screen.getByRole('button', { name: /Pular para Estagiário/i }));
    expect(screen.getByText('CAPÍTULO 1')).toBeInTheDocument();
  });

  it('runs full story loop from title screen through chapter intro, branching choice, mission terminal, deploy, and outro', async () => {
    await startCampaignToOffice('Marina');

    // Fast-travel to Helena (!) to receive NP-101
    fireEvent.click(screen.getByRole('button', { name: /Ir ⚡/i }));
    expect(screen.getByRole('dialog', { name: /Diálogo com Helena/i })).toBeInTheDocument();

    // Line 1 -> Line 2 (with branching choice)
    revealDialogueLine();
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));
    revealDialogueLine();
    const choiceBtn = await screen.findByRole('button', { name: /cobrir os casos de borda/i });
    fireEvent.click(choiceBtn);

    // Confirm trust increased from 60 -> 65
    expect(screen.getByText('65')).toBeInTheDocument();

    // Finish response line and final line to accept mission
    revealDialogueLine();
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));
    revealDialogueLine();
    fireEvent.click(screen.getByRole('button', { name: /Aceitar Missão/i }));

    expect(screen.getByText(/Objetivo: Sente no seu PC \(NP-101\)/i)).toBeInTheDocument();

    // Fast-travel to Player PC to open MissionTerminalModal
    fireEvent.click(screen.getByRole('button', { name: /Ir ⚡/i }));
    expect(screen.getByRole('dialog', { name: /Terminal de missão NP-101/i })).toBeInTheDocument();
    expect(await screen.findByText(/def calcular_desconto/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Rodar Testes/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Abrir PR/i })).toBeInTheDocument();
    expect(screen.queryByText(/Revelar solução/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Pular ticket/i)).not.toBeInTheDocument();

    // Request 3 progressive hints and verify cap
    fireEvent.click(screen.getAllByRole('button', { name: /Pedir dica \(0\/3\)/i })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: /Pedir dica \(1\/3\)/i })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: /Pedir dica \(2\/3\)/i })[0]);
    expect(screen.getByText(/Dica 3\/3/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pedir dica \(3\/3\)/i })).toBeDisabled();

    // Wait for mocked Pyodide ready status and submit PR
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir PR/i })).toBeEnabled();
    });
    fireEvent.click(screen.getByRole('button', { name: /Abrir PR/i }));

    const mergeBtn = await screen.findByRole('button', { name: /Merge & Deploy/i }, { timeout: 3000 });
    fireEvent.click(mergeBtn);

    // Returns to 2D office and triggers NP-101 post-mission outro dialogue
    expect(await screen.findByRole('dialog', { name: /Diálogo com Rafael/i })).toBeInTheDocument();
    expect(screen.getByText(/\+.*XP • NP-101 em produção!/i)).toBeInTheDocument();
    revealDialogueLine();
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));
    revealDialogueLine();
    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));

    // Next mission objective updates to Rafael (NP-102)
    expect(screen.getByText(/Objetivo: Fale com Rafael/i)).toBeInTheDocument();
  });

  it('opens Tablet with Kanban board, strict Sprint 2 lock, and future roadmap tracks', async () => {
    await startCampaignToOffice('Lucas');

    fireEvent.click(screen.getByRole('button', { name: /^Tablet$/i }));
    expect(screen.getByRole('dialog', { name: /Tablet da NovaPag/i })).toBeInTheDocument();
    expect(screen.getByText('NP-101')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /S2 · Júnior/i }));
    expect(screen.getByText(/Sprint 2 bloqueada \(trava rígida\)/i)).toBeInTheDocument();
    expect(screen.getByText('NP-201').closest('button')).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Carreira & Alas/i }));
    expect(screen.getByText('Cibersegurança & AppSec')).toBeInTheDocument();
    expect(screen.getByText('System Design & Arquitetura')).toBeInTheDocument();
    expect(screen.getAllByText(/Em breve/i).length).toBeGreaterThanOrEqual(2);
  });

  it('does not overwrite corrupted localStorage entry on initial mount', () => {
    const rawCorrupted = '{"schemaVersion":2,"future":"data"}';
    window.localStorage.setItem('novapag-dev-sim:state', rawCorrupted);
    render(<App />);
    expect(screen.getByText(/backup salvo localmente estava inválido/i)).toBeInTheDocument();
    expect(window.localStorage.getItem('novapag-dev-sim:state')).toBe(rawCorrupted);
  });

  it('cancels in-flight evaluation when importing a backup JSON', async () => {
    const deferred: { resolve?: (val: RawEvaluationResponse) => void } = {};
    mockRun.mockImplementationOnce(
      () =>
        new Promise<RawEvaluationResponse>((resolve) => {
          deferred.resolve = resolve;
        }),
    );

    await startCampaignToOffice('Ana');
    fireEvent.click(screen.getByRole('button', { name: /^Tablet$/i }));
    fireEvent.click(screen.getByText('NP-101'));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir PR/i })).toBeEnabled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Abrir PR/i }));
    fireEvent.click(screen.getByRole('button', { name: /Voltar ao Escritório/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Tablet$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Backup JSON/i }));

    const freshBackup = window.localStorage.getItem('novapag-dev-sim:state')!;
    const parsed = JSON.parse(freshBackup);
    parsed.tracks.python.ticketProgress['NP-101'].draftCode = '# importado\n';
    parsed.tracks.python.ticketProgress['NP-101'].prAttempts = 0;

    fireEvent.change(screen.getByPlaceholderText(/Ou cole aqui o JSON/i), {
      target: { value: JSON.stringify(parsed) },
    });
    fireEvent.click(screen.getByRole('button', { name: /Restaurar JSON colado/i }));
    fireEvent.click(screen.getByRole('button', { name: /Fechar backup/i }));

    // Resolve stale in-flight evaluation after import
    deferred.resolve?.({
      requestId: 'stale',
      status: 'ok',
      stdout: '',
      stderr: '',
      tests: [],
      findings: [],
      totalDurationMs: 5,
    });
    await new Promise((r) => setTimeout(r, 950));

    const saved = JSON.parse(window.localStorage.getItem('novapag-dev-sim:state')!);
    expect(saved.tracks.python.ticketProgress['NP-101'].draftCode).toBe('# importado\n');
    expect(saved.tracks.python.ticketProgress['NP-101'].prAttempts).toBe(0);
  });

  it('handles rejected runner.run() gracefully without crashing', async () => {
    mockRun.mockRejectedValueOnce(new Error('Falha no worker'));
    await startCampaignToOffice('Bia');
    fireEvent.click(screen.getByRole('button', { name: /^Tablet$/i }));
    fireEvent.click(screen.getByText('NP-101'));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Rodar Testes/i })).toBeEnabled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Rodar Testes/i }));
    expect(await screen.findByText(/Falha no worker/i)).toBeInTheDocument();
  });
});
