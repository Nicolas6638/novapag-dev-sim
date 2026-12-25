import {
  Award,
  Code2,
  KanbanSquare,
  MessageSquare,
} from 'lucide-react';
import type { GameState, TicketDefinition } from '../types/domain';

export interface SidebarNavProps {
  activeView: GameState['activeView'];
  activeIncident: TicketDefinition | null;
  hasSelectedTicket: boolean;
  onSelectView: (view: GameState['activeView']) => void;
}

const NAV_ITEMS: {
  id: GameState['activeView'];
  label: string;
  icon: typeof KanbanSquare;
}[] = [
  { id: 'board', label: 'Quadro da Sprint', icon: KanbanSquare },
  { id: 'chat', label: 'Chat da Squad', icon: MessageSquare },
  { id: 'workspace', label: 'Estação de Código', icon: Code2 },
  { id: 'career', label: 'Carreira & Trilhas', icon: Award },
];

export function SidebarNav({
  activeView,
  activeIncident,
  hasSelectedTicket,
  onSelectView,
}: SidebarNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="flex w-full shrink-0 flex-row gap-1 overflow-x-auto border-b border-[#28303b] bg-[#161b22] p-2 lg:w-56 lg:flex-col lg:border-r lg:border-b-0"
    >
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const active = activeView === id;
        const showIncidentDot = id === 'chat' && activeIncident !== null;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectView(id)}
            className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-xs font-medium transition ${
              active
                ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                : 'text-[#9aa6b2] hover:bg-[#1f2630] hover:text-[#e6edf3]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </span>
            {showIncidentDot && (
              <span
                className="h-2 w-2 rounded-full bg-rose-500"
                title="Incidente P0 ativo"
              />
            )}
            {id === 'workspace' && !hasSelectedTicket && (
              <span className="text-[10px] text-[#6e7b88]">—</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
