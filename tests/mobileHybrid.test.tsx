import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { InlineCodeText } from '../src/components/InlineCodeText';
import { PythonSymbolBar } from '../src/components/PythonSymbolBar';
import { OfficeCanvas } from '../src/components/rpg/OfficeCanvas';
import { LogicAcademyModal } from '../src/components/rpg/LogicAcademyModal';
import { TicketWorkspace } from '../src/components/TicketWorkspace';
import { createDefaultLogicState } from '../src/core/logicSelectors';
import { pythonTrack } from '../src/data/tracks/python';

describe('Hybrid PC / Tablet / Mobile components', () => {
  it('InlineCodeText renders backtick tokens as code chips without literal backticks', () => {
    const { container } = render(
      <p>
        <InlineCodeText text="Use `>=` e nunca `=>` para comparar `valor`." />
      </p>,
    );
    const codes = Array.from(container.querySelectorAll('code')).map((el) => el.textContent);
    expect(codes).toEqual(['>=', '=>', 'valor']);
    expect(container.textContent).not.toContain('`');
  });

  it('PythonSymbolBar inserts indentation and Python operators cleanly', () => {
    const onInsert = vi.fn();
    render(<PythonSymbolBar onInsert={onInsert} />);

    fireEvent.click(screen.getByRole('button', { name: /4 espaços/i }));
    fireEvent.click(screen.getByRole('button', { name: /Maior ou igual/i }));
    fireEvent.click(screen.getByRole('button', { name: /Dois-pontos/i }));

    expect(onInsert).toHaveBeenNthCalledWith(1, '    ');
    expect(onInsert).toHaveBeenNthCalledWith(2, '>=');
    expect(onInsert).toHaveBeenNthCalledWith(3, ':');
  });

  it('OfficeCanvas renders touch D-Pad and Interagir dock safely without matchMedia', () => {
    const origMatchMedia = window.matchMedia;
    // Simulate environment without matchMedia
    Object.defineProperty(window, 'matchMedia', { value: undefined, configurable: true });
    try {
      const onInteract = vi.fn();
      const onOpenTablet = vi.fn();
      render(
        <OfficeCanvas
          currentSprint={1}
          themeMode="day"
          incidentActive={false}
          avatarId="dev_cyan"
          muted
          disabled={false}
          objectiveTargetId="helena"
          objectiveUrgent={false}
          worldSignals={{
            completedCount: 0,
            cleanCodeCount: 0,
            incidentsResolved: 0,
            squadTrust: 60,
            choicesMade: {},
            sprintTicketStatuses: [],
            sprintCleanFlags: [],
            deployCelebrationUntilMs: 0,
            deployTargetStation: 'player_pc',
          }}
          fastTravelRequest={null}
          floatingToast={null}
          onInteract={onInteract}
          onOpenTablet={onOpenTablet}
        />,
      );

      expect(screen.getByLabelText('Controles táteis do escritório')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Mover para cima' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Mover para baixo' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Mover para esquerda' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Mover para direita' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Abrir Tablet/i }));
      expect(onOpenTablet).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        value: origMatchMedia,
        configurable: true,
      });
    }
  });

  it('LogicAcademyModal exposes mobile tabs and renders inline code without literal backticks', () => {
    const logic = createDefaultLogicState();
    render(
      <LogicAcademyModal
        open
        logic={logic}
        engineStatus="ready"
        isRunning={false}
        activePhaseId="L0-1"
        evaluation={null}
        onSelectPhase={vi.fn()}
        onSolveReasoning={vi.fn()}
        onChangeCode={vi.fn()}
        onResetCode={vi.fn()}
        onRequestHint={vi.fn()}
        onVerifyCode={vi.fn()}
        onSkipToInternship={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const reasoningTab = screen.getByRole('tab', { name: /1\. Conceito & Raciocínio/i });
    const codeTab = screen.getByRole('tab', { name: /2\. Código Python/i });
    expect(reasoningTab).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(codeTab);
    expect(codeTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('dialog', { name: /Academia de Lógica/i }).textContent).not.toContain('`total`');
  });

  it('TicketWorkspace exposes mobile tabs and switches automatically to Console on Rodar Testes', () => {
    const ticket = pythonTrack.tickets[0];
    const onRunLocal = vi.fn();
    render(
      <TicketWorkspace
        ticket={ticket}
        ticketProgress={{
          status: 'in_progress',
          draftCode: ticket.starterCode,
          hintsUsed: 0,
          prAttempts: 0,
          cleanCodeEarned: false,
          firstTryApproved: false,
        }}
        engineStatus="ready"
        isRunning={false}
        pipelinePreview={null}
        onBackToBoard={vi.fn()}
        onChangeCode={vi.fn()}
        onResetCode={vi.fn()}
        onRequestHint={vi.fn()}
        onRunLocal={onRunLocal}
        onOpenPr={vi.fn()}
        onMergeAndDeploy={vi.fn()}
      />,
    );

    const specTab = screen.getByRole('tab', { name: /Enunciado/i });
    const codeTab = screen.getByRole('tab', { name: /Código/i });
    const consoleTab = screen.getByRole('tab', { name: /Console/i });

    expect(specTab).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(codeTab);
    expect(codeTab).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Rodar Testes/i }));
    expect(onRunLocal).toHaveBeenCalledTimes(1);
    expect(consoleTab).toHaveAttribute('aria-selected', 'true');
  });
});
