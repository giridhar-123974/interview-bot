import heroImage from "@/assets/hero-image.jpg";

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Hero */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${heroImage})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-app-background/90 via-app-background/60 to-transparent" />
        <div className="relative z-10 flex flex-col justify-center px-12 text-foreground">
          <div className="max-w-md">
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-tech-primary to-tech-primary-hover bg-clip-text text-transparent">
              AI Interview Prep Assistant
            </h1>
            <p className="text-xl mb-8 text-muted-foreground">
              Master technical interviews with AI-powered guidance and comprehensive practice
            </p>
            <div className="space-y-4 text-sm text-muted-foreground">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-tech-primary rounded-full" />
                <span>Personalized interview preparation</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-tech-primary rounded-full" />
                <span>Real-time feedback and guidance</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-tech-primary rounded-full" />
                <span>Comprehensive practice sessions</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Auth Form */}
      <div className="flex-1 flex flex-col justify-center px-8 lg:px-16 bg-app-surface">
        <div className="w-full max-w-md mx-auto">
          <div className="mb-8 lg:hidden">
            <h1 className="text-2xl font-bold mb-2 text-center">
              AI Interview Prep Assistant
            </h1>
            <p className="text-center text-muted-foreground">
              Master technical interviews with AI-powered guidance
            </p>
          </div>
          
          <div className="mb-8">
            <h2 className="text-2xl font-semibold mb-2">{title}</h2>
            <p className="text-muted-foreground">{subtitle}</p>
          </div>
          
          {children}
        </div>
      </div>
    </div>
  );
}