import { motion } from 'motion/react';
import { processSteps } from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import SpatialCard3D from './SpatialCard3D';

function StageGyroSchematic({ activeIndex }: { activeIndex: number }) {
  const rotationDeg = activeIndex * 42;
  const innerDeg = -activeIndex * 65;

  return (
    <div className="relative flex h-full w-full items-center justify-center rounded-xl border border-[#A8C2D1]/35 bg-[#0E1620]">
      <svg
        viewBox="0 0 140 140"
        className="h-28 w-28 sm:h-32 sm:w-32"
        fill="none"
        aria-hidden="true"
      >
        {/* Outer architectural track */}
        <circle
          cx="70"
          cy="70"
          r="56"
          stroke="#8D9FB0"
          strokeOpacity="0.6"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />

        {/* Rotating primary gimbal ring */}
        <g
          style={{
            transform: `rotate(${rotationDeg}deg)`,
            transformOrigin: '70px 70px',
            transition: 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <circle cx="70" cy="70" r="46" stroke="#C8DCEB" strokeOpacity="0.55" strokeWidth="1.5" />
          <circle cx="70" cy="24" r="3.8" fill="#8EB8CC" />
          <line x1="70" y1="24" x2="70" y2="38" stroke="#8EB8CC" strokeWidth="1.6" />
        </g>

        {/* Counter-rotating crystal geometry */}
        <g
          style={{
            transform: `rotate(${innerDeg}deg)`,
            transformOrigin: '70px 70px',
            transition: 'transform 620ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <polygon
            points="70,38 98,70 70,102 42,70"
            fill="#8EB8CC"
            fillOpacity="0.2"
            stroke="#8EB8CC"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="70" cy="70" r="10" stroke="#F3F9FF" strokeOpacity="0.85" strokeWidth="1.5" />
        </g>

        {/* Stage ticks */}
        {processSteps.map((s, idx) => {
          const angle = (-90 + idx * 72) * (Math.PI / 180);
          const x = 70 + Math.cos(angle) * 56;
          const y = 70 + Math.sin(angle) * 56;
          const active = idx === activeIndex;
          return (
            <circle
              key={s.number}
              cx={x}
              cy={y}
              r={active ? 4 : 2.2}
              fill={active ? '#8EB8CC' : '#A8C2D1'}
            />
          );
        })}
      </svg>

      <span className="pointer-events-none absolute right-2.5 bottom-2 font-mono text-[10px] font-semibold text-[#8EB8CC] tabular-nums">
        GYRO 0{activeIndex + 1}
      </span>
    </div>
  );
}

export default function Process() {
  const { activeProcessStage, setActiveProcessStage } = useSpatialWorld();
  const activeStep = Math.min(processSteps.length - 1, Math.max(0, activeProcessStage));
  const progressPercent = ((activeStep + 1) / processSteps.length) * 100;

  return (
    <section
      id="process"
      className="pointer-events-none border-b border-[#A8C2D1]/18 bg-transparent py-28 text-[#F3F9FF] lg:py-36"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div
            data-interactive-surface="true"
            className="ice-hardware-panel pointer-events-auto rounded-2xl p-6 sm:p-8 lg:col-span-7"
          >
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">05</span>
              <span className="h-px w-8 bg-[#A8C2D1]/55" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#A8C2D1]">Creative Process</span>
            </div>
            <h2 className="mt-4 font-display text-3xl leading-[1.06] font-extrabold tracking-[-0.025em] text-[#F3F9FF] sm:text-4xl lg:text-[2.95rem]">
              From Idea to Execution.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-[1.68] text-[#C8DCEB] sm:text-[15px]">
              Every design and marketing engagement follows a deliberate five-stage workflow—connecting upfront research with crisp execution and post-launch refinement. Select any stage below to steer the 3D Arctic gyroscope.
            </p>
          </div>

          <div className="pointer-events-auto lg:col-span-5">
            <SpatialCard3D maxTilt={3.5} className="rounded-2xl">
              <div className="flex items-center gap-5 rounded-2xl border border-[#8EB8CC]/38 bg-[#101923]/78 p-4 shadow-[0_14px_38px_rgba(4,12,26,0.44)] sm:p-5">
                <button
                  type="button"
                  aria-label={`Advance process gyroscope (currently Stage ${processSteps[activeStep].number}: ${processSteps[activeStep].title})`}
                  onClick={() =>
                    setActiveProcessStage((activeStep + 1) % processSteps.length)
                  }
                  className="h-36 w-36 shrink-0 rounded-xl transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] sm:h-40 sm:w-40"
                >
                  <StageGyroSchematic activeIndex={activeStep} />
                </button>
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">
                    Stage {processSteps[activeStep].number} / 05
                  </p>
                  <p className="mt-1.5 font-display text-lg font-bold text-[#F3F9FF]">
                    {processSteps[activeStep].title}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#C8DCEB]">
                    {processSteps[activeStep].description}
                  </p>
                </div>
              </div>
            </SpatialCard3D>
          </div>
        </div>

        {/* Desktop Connecting Progress Beam */}
        <div className="mt-14 hidden lg:block" aria-hidden="true">
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#A8C2D1]/22">
            <div
              className="h-full bg-gradient-to-r from-[#A8C2D1] to-[#8EB8CC] transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Desktop Horizontal Timeline / Mobile Vertical Timeline */}
        <div className="pointer-events-auto mt-8 grid grid-cols-1 gap-4 lg:grid-cols-5">
          {processSteps.map((step, index) => {
            const isSelected = activeStep === index;
            return (
              <motion.button
                key={step.number}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveProcessStage(index)}
                onMouseEnter={() => setActiveProcessStage(index)}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.35, delay: index * 0.04 }}
                className={`group relative flex flex-col justify-between rounded-2xl border p-6 text-left transition-all duration-200 ${
                  isSelected
                    ? 'border-[#8EB8CC] bg-[#1B2A3A]/86 shadow-md'
                    : 'border-[#A8C2D1]/30 bg-[#101923]/72 hover:border-[#A8C2D1]/70 hover:bg-[#162230]/82'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isSelected ? 'text-[#8EB8CC]' : 'text-[#A8C2D1]'
                      }`}
                    >
                      {step.number}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-[2px] w-8 transition-colors ${
                        isSelected ? 'bg-[#8EB8CC]' : 'bg-[#A8C2D1]/35'
                      }`}
                    />
                  </div>

                  <h3 className="mt-5 font-display text-lg font-bold tracking-tight text-[#F3F9FF]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#C8DCEB]">
                    {step.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
