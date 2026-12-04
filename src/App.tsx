import { Suspense, lazy, useState } from 'react';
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

const World3D = lazy(() => import('./components/World3D'));
const ProjectModal = lazy(() => import('./components/ProjectModal'));
const AIAssistant = lazy(() => import('./components/AIAssistant'));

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
      <Suspense fallback={null}>
        <World3D />
      </Suspense>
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
    <SpatialWorldProvider>
      <AppContent />
    </SpatialWorldProvider>
  );
}
