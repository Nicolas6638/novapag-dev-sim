import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

describe('App integration smoke flow', () => {
  it('renders NovaPag, Estagiário, Sprint 1 tickets, strict gating, and forbids reveal/skip buttons', async () => {
    render(<App />);

    expect(screen.getByText('NovaPag')).toBeInTheDocument();
    expect(screen.getByText('Estagiário')).toBeInTheDocument();
    expect(screen.getByText('NP-101')).toBeInTheDocument();
    expect(screen.getByText(/S2 · Júnior/)).toBeInTheDocument();

    // Open NP-101
    fireEvent.click(screen.getByText('NP-101'));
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
    expect(screen.getByText('Em produção')).toBeInTheDocument();

    // Navigate to Career & Tracks and verify future roadmap tracks
    fireEvent.click(screen.getByRole('button', { name: /Carreira & Trilhas/i }));
    expect(screen.getByText('Cibersegurança & AppSec')).toBeInTheDocument();
    expect(screen.getByText('System Design & Arquitetura')).toBeInTheDocument();
    expect(screen.getAllByText(/Em breve/i).length).toBeGreaterThanOrEqual(2);
  });

  it('shows strict sprint lock notice when viewing Sprint 2 before completing Sprint 1', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /S2 · Júnior/i }));
    expect(screen.getByText(/Sprint 2 bloqueada \(trava rígida\)/i)).toBeInTheDocument();
    expect(screen.getByText('NP-201').closest('button')).toBeDisabled();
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

    render(<App />);
    fireEvent.click(screen.getByText('NP-101'));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir PR/i })).toBeEnabled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Abrir PR/i }));
    fireEvent.click(screen.getByRole('button', { name: /Backup/i }));

    // Export current state via textarea paste import while PR is still pending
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
    render(<App />);
    fireEvent.click(screen.getByText('NP-101'));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Rodar Testes/i })).toBeEnabled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Rodar Testes/i }));
    expect(await screen.findByText(/Falha no worker/i)).toBeInTheDocument();
  });
});
