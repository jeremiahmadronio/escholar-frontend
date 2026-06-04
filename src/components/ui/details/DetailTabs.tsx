import { useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

export interface DetailTab {
  id: string;
  label: ReactNode;
  content: ReactNode;
}

interface DetailTabsProps {
  tabs: DetailTab[];
  ariaLabel?: string;
}

/** Accessible tab switcher with keyboard navigation for detail page sections. */
const DetailTabs = ({
  tabs,
  ariaLabel = 'Record details',
}: DetailTabsProps) => {
  const [activeTabId, setActiveTabId] = useState(tabs[0]?.id ?? '');
  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];

  if (!activeTab) return null;

  const handleTabKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex: number;
    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (currentIndex + 1) % tabs.length;
        break;
      case 'ArrowLeft':
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    setActiveTabId(nextTab.id);
    document.getElementById(`detail-tab-${nextTab.id}`)?.focus();
  };

  return (
    <section>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex overflow-x-auto border-b border-slate-200"
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              id={`detail-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              aria-controls={`detail-panel-${tab.id}`}
              onClick={() => setActiveTabId(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`relative shrink-0 px-4 py-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset sm:px-5 ${
                isActive
                  ? 'text-primary'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-4 bottom-0 h-0.5 bg-primary sm:inset-x-5"
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="pt-5 sm:pt-6">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              id={`detail-panel-${tab.id}`}
              role="tabpanel"
              aria-labelledby={`detail-tab-${tab.id}`}
              hidden={!isActive}
              tabIndex={0}
              className="focus-visible:outline-none"
            >
              {isActive ? tab.content : null}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default DetailTabs;
