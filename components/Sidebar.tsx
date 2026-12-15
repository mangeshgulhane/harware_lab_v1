import React, { useMemo, useState } from 'react';
import type { Component, WiringError, Challenge, Connection } from '../types';
import { SunIcon, MoonIcon, FloppyDiskIcon, FolderOpenIcon } from './icons';
import { useTheme } from '../ThemeContext';

interface SidebarProps {
  onClear: () => void;
  onGenerateCode: () => void;
  isGenerating: boolean;
  hasDroppedComponents: boolean;
  canGenerateCode: boolean;
  availableComponents: Component[];
  projectIdea: string;
  onProjectIdeaChange: (idea: string) => void;
  onSuggestComponents: () => void;
  isSuggesting: boolean;
  onScaffoldProject: () => void;
  isScaffolding: boolean;
  remainingSuggestions: Record<string, number>;
  totalRemainingCount: number;
  unavailableSuggestions: string[];
  boardName?: string;
  onBack?: () => void;
  // Project management props
  projectName: string;
  onProjectNameChange: (name: string) => void;
  onSave: () => void;
  onLoad: () => void;
  wiringErrors: WiringError[];
  // Challenge props
  challenge: Challenge | null;
  isMcqPassed: boolean;
  onCheckSolution: () => void;
  onGetHint: () => void;
  isCheckingSolution: boolean;
  isGettingHint: boolean;
  userConnections: Connection[];
  // Search props
  componentSearchTerm: string;
  onComponentSearchChange: (term: string) => void;
}

const DraggableComponent: React.FC<{ component: Component; suggestionCount: number }> = ({ component, suggestionCount }) => {
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('application/json', JSON.stringify(component));
  };

  const highlightClass = suggestionCount > 0 ? 'ring-2 ring-cyan-400 shadow-cyan-400/30' : '';

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className={`relative flex flex-col items-center justify-start w-full py-1.5 px-1 rounded-lg bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 hover:border-cyan-500 dark:hover:border-cyan-500 dark:hover:bg-slate-700/90 hover:shadow-sm cursor-grab active:cursor-grabbing transition-all duration-150 ${highlightClass}`}
      aria-label={`Drag ${component.name}`}
      title={component.name}
    >
      {suggestionCount > 0 && (
        <div className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-cyan-500 text-[10px] font-bold text-white shadow ring-2 ring-white dark:ring-slate-800">
          {suggestionCount}
        </div>
      )}
      <component.Icon className="w-9 h-9 drop-shadow-sm shrink-0" />
      <p className="mt-1 text-[11px] leading-tight line-clamp-2 text-center font-medium text-gray-700 dark:text-gray-300 w-full break-words">
        {component.name}
      </p>
    </div>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ 
    onClear, 
    onGenerateCode, 
    isGenerating,
    hasDroppedComponents, 
    canGenerateCode,
    availableComponents,
    projectIdea,
    onProjectIdeaChange,
    onSuggestComponents,
    isSuggesting,
    onScaffoldProject,
    isScaffolding,
    remainingSuggestions,
    totalRemainingCount,
    unavailableSuggestions,
    onBack,
    projectName,
    onProjectNameChange,
    onSave,
    onLoad,
    wiringErrors,
    challenge,
    isMcqPassed,
    onCheckSolution,
    onGetHint,
    isCheckingSolution,
    isGettingHint,
    userConnections,
    componentSearchTerm,
    onComponentSearchChange,
}) => {
    const { theme, toggleTheme } = useTheme();
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isPromptCollapsed, setIsPromptCollapsed] = useState(false);
    const [isComponentsCollapsed, setIsComponentsCollapsed] = useState(false);
    
    const anyLoading = isGenerating || isSuggesting || isScaffolding || isCheckingSolution || isGettingHint;

    const helperText = useMemo(() => {
        if (anyLoading && isGenerating) return 'Generating project...';
        if (challenge) {
            if (!isMcqPassed) return 'Answer the question to begin the challenge.';
            if (!hasDroppedComponents) return 'Drag components from the list to start building.';
            if (userConnections.length === 0) return 'Wire your circuit or click "Wire for Me".';
            return 'Write your code and click "Check My Solution".';
        }
        if (!hasDroppedComponents) return 'Drag components onto the canvas to start.';
        if (!canGenerateCode) return 'Add all suggested components to continue.';
        return 'Click Generate when you are ready.';
    }, [hasDroppedComponents, canGenerateCode, isGenerating, challenge, userConnections, isMcqPassed, anyLoading]);

    const groupedComponents = useMemo(() => {
        return availableComponents.reduce((acc, component) => {
            const category = component.category || 'Miscellaneous';
            if (!acc[category]) {
                acc[category] = [];
            }
            acc[category].push(component);
            return acc;
        }, {} as Record<string, Component[]>);
    }, [availableComponents]);

    const categoryOrder = ['Input Devices', 'Output Devices', 'Sensors', 'Actuators', 'Drivers', 'Power'];
    const sortedCategories = Object.keys(groupedComponents).sort((a, b) => {
        const indexA = categoryOrder.indexOf(a);
        const indexB = categoryOrder.indexOf(b);
        if (indexA === -1 && indexB === -1) return a.localeCompare(b); // Sort unknown categories alphabetically
        if (indexA === -1) return 1; // Put unknown categories at the end
        if (indexB === -1) return -1;
        return indexA - indexB;
    });

  if (isSidebarCollapsed) {
    return (
      <aside className="w-12 bg-gray-100 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col items-center py-3 h-full shadow-lg shrink-0 transition-all duration-200">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-2 p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-200"
            aria-label="Go back"
            title="Go back"
            disabled={anyLoading}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}
        <button
          type="button"
          onClick={() => setIsSidebarCollapsed(false)}
          className="p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-200"
          aria-label="Expand Prompt & Sensors panel"
          title="Expand Prompt & Sensors panel"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => setIsSidebarCollapsed(false)}
          className="mt-4 flex-1 flex items-center justify-center w-full text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
          style={{ writingMode: 'vertical-rl' }}
          title="Expand Prompt & Sensors"
          aria-label="Expand Prompt & Sensors"
        >
          <span className="rotate-180">Prompt &amp; Sensors</span>
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="mt-auto p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          aria-label="Toggle theme"
          title="Toggle theme"
        >
          {theme === 'dark' ? (
            <SunIcon className="w-5 h-5 text-yellow-400" />
          ) : (
            <MoonIcon className="w-5 h-5 text-gray-700" />
          )}
        </button>
      </aside>
    );
  }

  return (
    <aside className="w-96 max-w-full bg-gray-100 dark:bg-gray-800 p-4 flex flex-col h-full shadow-lg shrink-0 transition-all duration-200">
        <div className="flex items-center mb-3 pb-3 border-b border-gray-200 dark:border-gray-700">
            {onBack && (
              <button type="button" onClick={onBack} className="mr-2 p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors" aria-label="Go back" disabled={anyLoading}>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}
            <input
              type="text"
              value={projectName}
              onChange={(e) => onProjectNameChange(e.target.value)}
              className="text-lg font-bold bg-transparent text-gray-900 dark:text-white truncate min-w-0 flex-1 focus:ring-1 focus:ring-cyan-500 focus:bg-white dark:focus:bg-gray-700 rounded-md -ml-1 px-1"
              aria-label="Project Name"
              disabled={anyLoading}
            />
             <div className="ml-2 flex items-center shrink-0">
                <button
                  type="button"
                  onClick={onSave}
                  className="p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                  aria-label="Save project"
                  title="Save project"
                  disabled={anyLoading || !!challenge}
                  hidden={!!challenge}
                >
                    <FloppyDiskIcon className="w-5 h-5 text-gray-700 dark:text-gray-200" />
                </button>
                 <button
                  type="button"
                  onClick={onLoad}
                  className="p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                  aria-label="Load project"
                  title="Load project"
                  disabled={anyLoading || !!challenge}
                  hidden={!!challenge}
                >
                    <FolderOpenIcon className="w-5 h-5 text-gray-700 dark:text-gray-200" />
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                  aria-label="Toggle theme"
                  title="Toggle theme"
                >
                  {theme === 'dark' ? (
                    <SunIcon className="w-5 h-5 text-yellow-400" />
                  ) : (
                    <MoonIcon className="w-5 h-5 text-gray-700" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsSidebarCollapsed(true)}
                  className="p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-200"
                  aria-label="Collapse Prompt & Sensors panel"
                  title="Collapse Prompt & Sensors panel"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7M19 19l-7-7 7-7" />
                  </svg>
                </button>
            </div>
        </div>
        
        <div className="mb-3 pb-3 border-b border-gray-200 dark:border-gray-700">
            <div className={`flex justify-between items-center ${isPromptCollapsed ? '' : 'mb-2'}`}>
                <button
                  type="button"
                  onClick={() => setIsPromptCollapsed(prev => !prev)}
                  aria-expanded={!isPromptCollapsed}
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className={`h-4 w-4 transition-transform duration-150 ${isPromptCollapsed ? '-rotate-90' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                  <span>{challenge ? 'Challenge Goal' : 'Have an Idea?'}</span>
                </button>
                {!challenge && totalRemainingCount > 0 && (
                    <span className="text-xs font-medium text-cyan-700 dark:text-cyan-300 bg-cyan-100 dark:bg-cyan-900/50 px-2 py-0.5 rounded-full">
                        {totalRemainingCount} components to add
                    </span>
                )}
            </div>

            {!isPromptCollapsed && (
              challenge ? (
                <div>
                    <p className="mt-1 text-sm text-gray-800 dark:text-gray-200 bg-white/50 dark:bg-gray-900/50 p-3 rounded-md">{challenge.goal}</p>
                    <div className="flex space-x-2 mt-2">
                         <button
                            onClick={onGenerateCode}
                            disabled={isGenerating || isCheckingSolution || isGettingHint || !hasDroppedComponents || !isMcqPassed}
                            className="flex-1 px-4 py-2 text-sm font-semibold bg-cyan-600 text-white hover:bg-cyan-700 rounded-md transition-colors flex items-center justify-center disabled:bg-gray-400 dark:disabled:bg-gray-600"
                        >
                           {isGenerating ? 'Wiring...' : 'Wire for Me'}
                        </button>
                        <button
                            onClick={onGetHint}
                            disabled={isGettingHint || isCheckingSolution || !isMcqPassed}
                            className="flex-1 px-4 py-2 text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 rounded-md transition-colors flex items-center justify-center disabled:bg-gray-400 dark:disabled:bg-gray-600"
                        >
                            {isGettingHint ? '...' : 'Hint'}
                        </button>
                        <button 
                            onClick={onClear} 
                            className="px-3 py-1 text-sm bg-red-600 hover:bg-red-700 rounded-md transition-colors text-white disabled:bg-gray-400"
                            disabled={anyLoading}
                            aria-label="Start Over"
                        >
                            Reset
                        </button>
                    </div>
                </div>
              ) : (
                <>
                    <label htmlFor="project-idea" className="sr-only">Have an Idea?</label>
                    <textarea
                        id="project-idea"
                        rows={7}
                        value={projectIdea}
                        onChange={(e) => onProjectIdeaChange(e.target.value)}
                        placeholder="e.g., a blinking light or a moving servo"
                        className="w-full min-h-[160px] resize-y bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-md p-2.5 text-sm leading-relaxed text-gray-800 dark:text-gray-200 focus:ring-cyan-500 focus:border-cyan-500"
                        disabled={anyLoading}
                    />
                     <div className="flex space-x-2 mt-2">
                        <button
                            onClick={onSuggestComponents}
                            disabled={isSuggesting || isScaffolding || !projectIdea}
                            className="flex-1 px-4 py-2 text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 rounded-md transition-colors flex items-center justify-center disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:text-gray-500 dark:disabled:text-gray-400 disabled:cursor-not-allowed"
                        >
                            {isSuggesting ? '...' : 'Suggest'}
                        </button>
                         <button
                            onClick={onScaffoldProject}
                            disabled={isScaffolding || isSuggesting || !projectIdea || isGenerating}
                            className="flex-1 px-4 py-2 text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 rounded-md transition-colors flex items-center justify-center disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:text-gray-500 dark:disabled:text-gray-400 disabled:cursor-not-allowed"
                        >
                            {isScaffolding ? '...' : 'Scaffold'}
                        </button>
                         <button 
                            onClick={onClear} 
                            className="px-3 py-1 text-sm bg-red-600 hover:bg-red-700 rounded-md transition-colors text-white disabled:bg-red-400 dark:disabled:bg-red-900 disabled:text-gray-200 dark:disabled:text-gray-500 disabled:cursor-not-allowed"
                            disabled={anyLoading}
                            aria-label="Start a new project"
                        >
                            New
                        </button>
                    </div>
                </>
              )
            )}
            
            {wiringErrors.length > 0 && (
                <div className="mt-4 p-3 bg-red-100 dark:bg-red-900/30 border-l-4 border-red-500 text-red-800 dark:text-red-200" role="alert">
                    <div className="flex">
                        <div className="py-1 shrink-0"><svg className="fill-current h-6 w-6 text-red-500 mr-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 5v4h2V7H9zm0 6v2h2v-2H9z"/></svg></div>
                        <div>
                            <p className="font-bold text-sm mb-1">Wiring Validation</p>
                            <ul className="list-disc list-inside text-xs space-y-1">
                                {wiringErrors.map((error, i) => <li key={i}><strong>{error.type}:</strong> {error.message}</li>)}
                            </ul>
                        </div>
                    </div>
                </div>
            )}
            {unavailableSuggestions.length > 0 && (
                <div className="mt-4 p-3 bg-orange-100 dark:bg-orange-900/30 border-l-4 border-orange-500 text-orange-800 dark:text-orange-200" role="alert">
                     <div className="flex">
                        <div className="py-1 shrink-0"><svg className="fill-current h-6 w-6 text-orange-500 mr-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 5v4h2V7H9zm0 6v2h2v-2H9z"/></svg></div>
                        <div>
                            <p className="font-bold text-sm mb-1">Unavailable Components</p>
                            <p className="text-xs mb-2">The AI suggested some components not in our inventory:</p>
                            <ul className="list-disc list-inside text-xs mb-2 font-mono">
                                {unavailableSuggestions.map(id => <li key={id}>{id}</li>)}
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>

        <button
          type="button"
          onClick={() => setIsComponentsCollapsed(prev => !prev)}
          aria-expanded={!isComponentsCollapsed}
          className="flex items-center justify-between w-full text-left text-base font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-2 transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className={`h-4 w-4 transition-transform duration-150 ${isComponentsCollapsed ? '-rotate-90' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
            <span>{challenge ? 'Available Components' : 'Component List'}</span>
          </span>
          <span className="text-xs font-normal text-gray-400 dark:text-gray-500">
            {availableComponents.length}
          </span>
        </button>

        {!isComponentsCollapsed && (
          <>
            <div className="relative mb-2">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M15.7955 15.8111L21 21M18 10.5C18 14.6421 14.6421 18 10.5 18C6.35786 18 3 14.6421 3 10.5C3 6.35786 6.35786 3 10.5 3C14.6421 3 18 6.35786 18 10.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </span>
                <input
                    type="search"
                    value={componentSearchTerm}
                    onChange={(e) => onComponentSearchChange(e.target.value)}
                    placeholder="Search components..."
                    className="w-full bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-md py-1.5 pl-10 pr-4 text-sm text-gray-800 dark:text-gray-200 focus:ring-cyan-500 focus:border-cyan-500"
                    disabled={anyLoading}
                    aria-label="Search for components"
                />
            </div>
            <div className="flex-grow overflow-y-auto pr-2 -mr-2 pt-1">
              {sortedCategories.map(category => (
                <div key={category} className="mb-2">
                    <h3 className="text-xs font-bold uppercase text-gray-400 dark:text-gray-500 tracking-wider mb-1 px-1">{category}</h3>
                    <div className="grid grid-cols-3 gap-1">
                        {groupedComponents[category].map((component) => (
                            <DraggableComponent 
                                key={component.id} 
                                component={component} 
                                suggestionCount={remainingSuggestions[component.id] || 0}
                            />
                        ))}
                    </div>
                </div>
              ))}
            </div>
          </>
        )}
        
        <div className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
            {!challenge && (
              <button
                onClick={onGenerateCode}
                disabled={anyLoading || !canGenerateCode}
                className="w-full px-4 py-2 text-sm font-semibold text-white bg-cyan-600 hover:bg-cyan-700 rounded-md transition-colors flex items-center justify-center disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:text-gray-500 dark:disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                  {isGenerating ? '...' : 'Generate Code'}
              </button>
            )}
            
            {challenge && (
                 <button
                    onClick={onCheckSolution}
                    disabled={isCheckingSolution || isGettingHint || !hasDroppedComponents || userConnections.length === 0}
                    className="w-full px-4 py-2 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-md transition-colors flex items-center justify-center disabled:bg-gray-400 dark:disabled:bg-gray-600"
                >
                    {isCheckingSolution ? 'Checking...' : 'Check My Solution'}
                </button>
            )}
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-3 text-center">
                {helperText}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 text-center">
                Copyright &copy; 2025 Mangesh Gulhane. All Rights Reserved.
            </p>
        </div>
    </aside>
  );
};

export default Sidebar;