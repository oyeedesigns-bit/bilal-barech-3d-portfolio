import { Component, ReactNode, Suspense, lazy, useState } from 'react';
import { ProjectCaseStudy, servicesData } from './data/portfolioData';
import { SpatialWorldProvider, useSpatialWorld } from './context/SpatialWorldContext';
import ReadingProgressBar from './components/ReadingProgressBar';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Expertise from './components/Expertise';
import Services from './components/Services';
import Portfolio from './components/Portfolio';
import Process from './components/Process';
import Testimonials from './components/Testimonials';
import Contact from './components/Contact';
import Footer from './components/Footer';
import SpatialTransitionOverlay from './components/SpatialTransitionOverlay';
import SpatialCompassHUD from './components/SpatialCompassHUD';
import SpatialWorldDock from './components/SpatialWorldDock';
import CinematicIntroOverlay from './components/CinematicIntroOverlay';

const loadWorld3D = () => import('./components/World3D');
void loadWorld3D();
const World3D = lazy(loadWorld3D);
const ProjectModal = lazy(() => import('./components/ProjectModal'));
const AIAssistant = lazy(() => import('./components/AIAssistant'));

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

function AppContent() {
  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);
  const [preselectedService, setPreselectedService] = useState<string>(servicesData[0].title);
  const {
    zenMode,
    introState,
    selectedWorkCategory,
    setSelectedWorkCategory,
    navigateToSection,
  } = useSpatialWorld();

  const handleEnquireFromModal = (category: string) => {
    setPreselectedService(category);
    navigateToSection('contact');
  };

  const hideOverlayChrome = zenMode || introState === 'playing';

  return (
    <div className="relative min-h-screen bg-[#0E1620] text-[#EEF3F7]">
      <ErrorBoundary
        fallback={
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#162230] via-[#101822] to-[#0E1620]"
          />
        }
      >
        <Suspense fallback={null}>
          <World3D />
        </Suspense>
      </ErrorBoundary>
      <CinematicIntroOverlay />
      <SpatialTransitionOverlay />
      <ReadingProgressBar />
      <Navbar />
      <SpatialCompassHUD />
      <SpatialWorldDock />

      <main
        className={`relative z-10 transition-opacity duration-500 ${
          hideOverlayChrome ? 'pointer-events-none opacity-0 select-none' : 'opacity-100'
        }`}
      >
        <Hero />
        <About />
        <Expertise />
        <Services
          onSelectServiceForContact={(serviceTitle) => setPreselectedService(serviceTitle)}
          onExploreCategory={(category) => setSelectedWorkCategory(category)}
        />
        <Portfolio
          activeCategory={selectedWorkCategory}
          onCategoryChange={setSelectedWorkCategory}
          onSelectProject={setSelectedProject}
          onRequestLogo={() => handleEnquireFromModal(servicesData[0].title)}
          onRequestSocialDesign={() => handleEnquireFromModal(servicesData[1].title)}
          onRequestSeoService={() => handleEnquireFromModal(servicesData[2].title)}
          onRequestVideoEdit={() => handleEnquireFromModal(servicesData[3].title)}
        />
        <Process />
        <Testimonials />
        <Contact preselectedService={preselectedService} />
      </main>

      <div
        className={`relative z-10 transition-opacity duration-500 ${
          hideOverlayChrome ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <Footer />
      </div>

      {!hideOverlayChrome && (
        <Suspense fallback={null}>
          <AIAssistant />
        </Suspense>
      )}

      <Suspense fallback={null}>
        <ProjectModal
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onSelectProject={(project) => setSelectedProject(project)}
          onEnquireAboutProject={handleEnquireFromModal}
        />
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0E1620] px-6 text-center text-[#EEF3F7]">
          <h1 className="font-display text-2xl font-bold">Bilal Barech — Portfolio</h1>
          <p className="mt-2 max-w-md text-sm text-[#C8DCEB]">
            Something interrupted loading the interactive view. Reload the page or contact Bilal directly at BRIX.PIXELL@GMAIL.COM.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-lg bg-[#8EB8CC] px-5 py-2.5 text-sm font-bold text-[#0E1620]"
          >
            Reload Page
          </button>
        </div>
      }
    >
      <SpatialWorldProvider>
        <AppContent />
      </SpatialWorldProvider>
    </ErrorBoundary>
  );
}
