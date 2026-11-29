/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Analytics } from '@vercel/analytics/react';
import { AppProvider, useApp } from './context/AppContext';
import { isRouteEnabled } from './config/features';
import { AppShell } from './components/AppShell';
import { AuthModal } from './components/AuthModal';
import { HomeView } from './modules/HomeView';
import { CurriculumView } from './modules/CurriculumView';
import { AtomLab } from './modules/AtomLab';
import { MoleculeX } from './modules/MoleculeX';
import { ReactionVerse } from './modules/ReactionVerse';
import { ChemLab360 } from './modules/ChemLab360';
import { ChemGraph } from './modules/ChemGraph';
import { ChemQuest } from './modules/ChemQuest';
import { WorkspaceView } from './modules/WorkspaceView';
import { ChemMentorAI } from './modules/ChemMentorAI';

const ActiveRouteView: React.FC = () => {
  const { route } = useApp();

  if (!isRouteEnabled(route)) {
    return <HomeView />;
  }

  switch (route) {
    case 'home':
      return <HomeView />;
    case 'curriculum':
      return <CurriculumView />;
    case 'atomlab':
      return <AtomLab />;
    case 'moleculex':
      return <MoleculeX />;
    case 'reactionverse':
      return <ReactionVerse />;
    case 'chemlab360':
      return <ChemLab360 />;
    case 'chemgraph':
      return <ChemGraph />;
    case 'chemquest':
      return <ChemQuest />;
    case 'workspace':
      return <WorkspaceView />;
    case 'chemmentor':
      return <ChemMentorAI />;
    default:
      return <HomeView />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActiveRouteView />
      </AppShell>
      <AuthModal />
      <Analytics />
    </AppProvider>
  );
}
