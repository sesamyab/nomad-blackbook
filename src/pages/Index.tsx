import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Directory from "@/components/Directory";
import MapSection from "@/components/MapSection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <Directory />
      <div id="map">
        <MapSection />
      </div>
      <Footer />
    </div>
  );
};

export default Index;
