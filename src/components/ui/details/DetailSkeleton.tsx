import DetailPageLayout from './DetailPageLayout';

interface DetailSkeletonProps {
  backLabel: string;
  onBack: () => void;
  tabCount?: number;
  infoCardCount?: number;
}

/** Loading placeholder layout for detail pages. */
const DetailSkeleton = ({
  backLabel,
  onBack,
  tabCount = 3,
  infoCardCount = 2,
}: DetailSkeletonProps) => (
  <div className="animate-pulse">
    <DetailPageLayout
      backLabel={backLabel}
      onBack={onBack}
      header={
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3.5 lg:flex-col">
            <div className="h-24 w-24 shrink-0 rounded-full bg-slate-200 lg:h-28 lg:w-28" />
            <div className="w-full space-y-2">
              <div className="mx-auto h-5 w-36 rounded bg-slate-200" />
              <div className="mx-auto h-3.5 w-28 rounded bg-slate-100" />
            </div>
          </div>
          <div className="mt-5 flex justify-center gap-2 border-t border-slate-100 pt-4">
            <div className="h-6 w-20 rounded-full bg-slate-100" />
            <div className="h-6 w-24 rounded-full bg-slate-100" />
          </div>
        </aside>
      }
    >
      <div>
        <div className="flex gap-2 overflow-hidden border-b border-slate-200">
          {Array.from({ length: tabCount }).map((_, index) => (
            <div key={index} className="px-4 py-3.5">
              <div
                className={`h-4 rounded ${
                  index === 0 ? 'w-20 bg-blue-200' : 'w-24 bg-slate-200'
                }`}
              />
            </div>
          ))}
        </div>
        <div className="space-y-5 pt-5">
          {Array.from({ length: infoCardCount }).map((_, cardIndex) => (
            <section
              key={cardIndex}
              className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="h-4 w-40 rounded bg-slate-200" />
              <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((__, fieldIndex) => (
                  <div key={fieldIndex} className="space-y-2">
                    <div className="h-2.5 w-20 rounded bg-slate-200" />
                    <div className="h-4 w-32 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </DetailPageLayout>
  </div>
);

export default DetailSkeleton;
