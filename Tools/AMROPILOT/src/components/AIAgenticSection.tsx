import { motion } from "framer-motion";
import { Search, PenTool, TrendingUp, Shield, Globe, BarChart3, ArrowRight, Zap, Brain, Target, Sparkles } from "lucide-react";

const aiAgents = [
  {
    icon: Search,
    title: "RESEARCH AGENTS",
    emoji: "🔍",
    description: "Real-time SERP analysis\nCompetitor intelligence",
    color: "from-cyan-500/10 to-cyan-600/20",
    iconColor: "text-cyan-400"
  },
  {
    icon: PenTool,
    title: "CONTENT AGENTS",
    emoji: "✍️",
    description: "Human-like writing with\nperfect brand voice",
    color: "from-cyan-400/10 to-teal-500/20",
    iconColor: "text-cyan-400"
  },
  {
    icon: TrendingUp,
    title: "SEO AGENTS",
    emoji: "📈",
    description: "Advanced optimization\nSemantic understanding",
    color: "from-teal-500/10 to-cyan-500/20",
    iconColor: "text-cyan-400"
  },
  {
    icon: Shield,
    title: "QUALITY AGENTS",
    emoji: "🔒",
    description: "9.6/10 content standards\nQuality assurance",
    color: "from-cyan-600/10 to-blue-500/20",
    iconColor: "text-cyan-400"
  },
  {
    icon: Globe,
    title: "PUBLISHING AGENTS",
    emoji: "🌐",
    description: "Multi-platform distribution\nAutomated scheduling",
    color: "from-cyan-300/10 to-cyan-600/20",
    iconColor: "text-cyan-400"
  },
  {
    icon: BarChart3,
    title: "ANALYTICS AGENTS",
    emoji: "📊",
    description: "Performance tracking\nROI optimization",
    color: "from-teal-400/10 to-cyan-500/20",
    iconColor: "text-cyan-400"
  }
];

const performanceMetrics = [
  {
    value: "96%",
    label: "AI Detection Bypass",
    description: "Industry-leading stealth"
  },
  {
    value: "9.6/10",
    label: "Content Quality Score",
    description: "Superior quality standards"
  },
  {
    value: "$6.12",
    label: "ROI per $1 Invested",
    description: "Exceptional returns"
  },
  {
    value: "#1",
    label: "Search Ranking Position",
    description: "Dominate search results"
  },
  {
    value: "85",
    label: "Articles per Day Capacity",
    description: "Unmatched productivity"
  }
];


const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut"
    }
  }
};

const floatingVariants = {
  animate: {
    y: [-5, 5, -5],
    transition: {
      duration: 3,
      repeat: Infinity,
      ease: "easeInOut"
    }
  }
};

const workflowSteps = [
  {
    id: 1,
    title: "Input Analysis",
    subtitle: "AI Understands Your Needs",
    icon: Brain,
    color: "from-cyan-400 to-cyan-600",
    bgColor: "bg-cyan-500/10",
    iconColor: "text-cyan-400",
    description: "Natural language processing analyzes your content requirements, target audience, and business goals",
    features: ["Topic Understanding", "Audience Analysis", "Goal Setting", "Content Type Detection"]
  },
  {
    id: 2,
    title: "Research & Discovery",
    subtitle: "AI Agents Gather Intelligence",
    icon: Search,
    color: "from-cyan-500 to-teal-500",
    bgColor: "bg-cyan-500/10",
    iconColor: "text-cyan-400",
    description: "Multiple AI agents collaborate to research competitors, trends, and optimization opportunities",
    features: ["SERP Analysis", "Competitor Research", "Keyword Discovery", "Trend Analysis"]
  },
  {
    id: 3,
    title: "Content Generation",
    subtitle: "AI Writers Create Magic",
    icon: PenTool,
    color: "from-cyan-600 to-blue-500",
    bgColor: "bg-cyan-500/10",
    iconColor: "text-cyan-400",
    description: "Specialized content agents write human-like articles with perfect brand voice and SEO optimization",
    features: ["Human-like Writing", "Brand Voice Match", "SEO Integration", "Quality Assurance"]
  },
  {
    id: 4,
    title: "Optimization & Enhancement",
    subtitle: "AI Perfects Every Detail",
    icon: Target,
    color: "from-teal-500 to-cyan-500",
    bgColor: "bg-cyan-500/10",
    iconColor: "text-cyan-400",
    description: "Advanced algorithms optimize content for search engines, readability, and conversion",
    features: ["SEO Optimization", "Link Building", "Image Generation", "Performance Tuning"]
  },
  {
    id: 5,
    title: "Publishing & Analytics",
    subtitle: "AI Delivers Results",
    icon: BarChart3,
    color: "from-cyan-300 to-cyan-600",
    bgColor: "bg-cyan-500/10",
    iconColor: "text-cyan-400",
    description: "Multi-platform publishing with real-time analytics and continuous performance optimization",
    features: ["Multi-Platform Publishing", "Performance Tracking", "ROI Analytics", "Continuous Learning"]
  }
];

const connectionVariants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { duration: 2, ease: "easeInOut" },
      opacity: { duration: 0.5 }
    }
  }
};

export const AIAgenticSection = () => {
  return (
    <div className="py-16 md:py-24 bg-background overflow-hidden">
      {/* AI Agentic Revolution Section */}
      <section className="relative">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={containerVariants}
            className="text-center mb-16"
          >
            <motion.h2
              variants={itemVariants}
              className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6"
            >
              <span className="bg-gradient-hero bg-clip-text text-transparent">
                Meet AmroPilot: The AI Agentic Revolution
              </span>
            </motion.h2>
            <motion.p
              variants={itemVariants}
              className="text-lg sm:text-xl md:text-2xl text-muted-foreground max-w-4xl mx-auto leading-relaxed"
            >
              Unlike basic AI writers, AmroPilot deploys specialized AI agents that collaborate like your dream content team - delivering human-like content that dominates search rankings.
            </motion.p>
          </motion.div>

          {/* AI Agents Grid */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={containerVariants}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-20"
          >
            {aiAgents.map((agent, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                whileHover={{ scale: 1.05, y: -5 }}
                className="group relative"
              >
                <div className={`bg-gradient-to-br ${agent.color} backdrop-blur-sm rounded-2xl p-6 border border-border/50 hover:border-primary/30 transition-all duration-500 hover:shadow-2xl hover:shadow-primary/10`}>
                  <motion.div
                    variants={floatingVariants}
                    animate="animate"
                    className="flex items-center gap-4 mb-4"
                  >
                    <div className="text-3xl">{agent.emoji}</div>
                    <div className={`w-12 h-12 rounded-xl bg-background/80 flex items-center justify-center ${agent.iconColor}`}>
                      <agent.icon className="w-6 h-6" />
                    </div>
                  </motion.div>
                  <h3 className="text-lg font-bold mb-3 text-foreground group-hover:text-primary transition-colors">
                    {agent.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                    {agent.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Performance Metrics Section */}
      <section className="relative py-16">
        <div className="absolute inset-0 bg-card" />
        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={containerVariants}
            className="text-center mb-16"
          >
            <motion.h2
              variants={itemVariants}
              className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 text-foreground"
            >
              Industry-Leading Performance That Delivers Results
            </motion.h2>
            <motion.div
              variants={itemVariants}
              className="mb-12"
            >
              <img
                src="https://user-gen-media-assets.s3.amazonaws.com/gemini_images/7c880ca8-0342-4fc0-99d6-49964e40590f.png"
                alt="Business teams achieving exceptional results with AmroPilot's content automation platform"
                className="w-full max-w-4xl mx-auto rounded-2xl shadow-2xl"
              />
              <p className="text-sm text-muted-foreground mt-4 italic">
                Business teams achieving exceptional results with AmroPilot's content automation platform
              </p>
            </motion.div>
          </motion.div>

          {/* Performance Metrics Grid */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={containerVariants}
            className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-16"
          >
            {performanceMetrics.map((metric, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                whileHover={{ scale: 1.05 }}
                className="text-center group"
              >
                <div className="bg-background rounded-2xl p-6 border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-lg">
                  <motion.div
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    transition={{ delay: index * 0.1, type: "spring", stiffness: 200 }}
                    className="text-3xl md:text-4xl font-bold text-primary mb-2"
                  >
                    {metric.value}
                  </motion.div>
                  <h3 className="text-sm font-semibold text-foreground mb-1">
                    {metric.label}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {metric.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Competitive Advantage */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={containerVariants}
            className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-3xl p-8 mb-16"
          >
            <motion.h3
              variants={itemVariants}
              className="text-2xl md:text-3xl font-bold mb-8 text-center text-foreground"
            >
              Competitive Advantage
            </motion.h3>
            <motion.div
              variants={containerVariants}
              className="grid md:grid-cols-2 gap-6"
            >
              {[
                "+1.2 points higher content quality than ChatGPT",
                "+8% better AI detection bypass than Claude",
                "+$2.11 more ROI per dollar than Jasper",
                "Industry's only AI Agentic architecture"
              ].map((advantage, index) => (
                <motion.div
                  key={index}
                  variants={itemVariants}
                  className="flex items-center gap-3"
                >
                  <div className="w-2 h-2 bg-primary rounded-full" />
                  <span className="text-muted-foreground font-medium">{advantage}</span>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Workflow Process Section */}
      <section className="relative py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={containerVariants}
            className="text-center mb-16"
          >
            <motion.h2
              variants={itemVariants}
              className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6"
            >
              <span className="bg-gradient-hero bg-clip-text text-transparent">
                How AmroPilot Transforms Content Creation
              </span>
            </motion.h2>
            {/* AmroPilot Workflow Animation */}
            <motion.div
              variants={itemVariants}
              className="mb-16"
            >
              <div className="relative">
                {/* Background Pattern */}
                <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-accent/5 rounded-3xl" />

                {/* Workflow Steps */}
                <div className="relative z-10 space-y-8">
                  {workflowSteps.map((step, index) => (
                    <motion.div
                      key={step.id}
                      initial={{ opacity: 0, x: index % 2 === 0 ? -100 : 100 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.2, duration: 0.8, ease: "easeOut" }}
                      viewport={{ once: true, amount: 0.3 }}
                      className={`flex items-center gap-8 ${
                        index % 2 === 0 ? 'flex-row' : 'flex-row-reverse'
                      }`}
                    >
                      {/* Step Content */}
                      <div className={`flex-1 ${index % 2 === 0 ? 'text-left' : 'text-right'}`}>
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          className="bg-card/80 backdrop-blur-sm border border-border rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all duration-500"
                        >
                          <div className={`flex items-center gap-4 mb-4 ${
                            index % 2 === 0 ? 'justify-start' : 'justify-end'
                          }`}>
                            <div className={`w-16 h-16 rounded-2xl ${step.bgColor} flex items-center justify-center`}>
                              <step.icon className={`w-8 h-8 ${step.iconColor}`} />
                            </div>
                            <div>
                              <h3 className="text-2xl font-bold text-foreground">{step.title}</h3>
                              <p className="text-primary font-medium">{step.subtitle}</p>
                            </div>
                          </div>

                          <p className="text-muted-foreground mb-4 leading-relaxed">
                            {step.description}
                          </p>

                          <div className={`grid grid-cols-2 gap-2 ${
                            index % 2 === 0 ? 'text-left' : 'text-right'
                          }`}>
                            {step.features.map((feature, featureIndex) => (
                              <motion.div
                                key={featureIndex}
                                initial={{ opacity: 0, scale: 0.8 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                transition={{ delay: (index * 0.2) + (featureIndex * 0.1) }}
                                className="flex items-center gap-2"
                              >
                                <Sparkles className="w-3 h-3 text-primary" />
                                <span className="text-xs text-muted-foreground">{feature}</span>
                              </motion.div>
                            ))}
                          </div>
                        </motion.div>
                      </div>

                      {/* Animated Step Number */}
                      <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        whileInView={{ scale: 1, rotate: 0 }}
                        transition={{ delay: index * 0.2 + 0.3, duration: 0.6, type: "spring", stiffness: 200 }}
                        whileHover={{ scale: 1.1, rotate: 5 }}
                        className="relative z-20"
                      >
                        <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${step.color} flex items-center justify-center shadow-lg`}>
                          <span className="text-2xl font-bold text-white">{step.id}</span>
                        </div>

                        {/* Connecting Line */}
                        {index < workflowSteps.length - 1 && (
                          <motion.div
                            initial={{ scaleY: 0 }}
                            whileInView={{ scaleY: 1 }}
                            transition={{ delay: index * 0.2 + 0.8, duration: 0.8 }}
                            className="absolute top-full left-1/2 transform -translate-x-1/2 w-1 h-16 bg-gradient-to-b from-primary to-accent origin-top"
                          />
                        )}
                      </motion.div>
                    </motion.div>
                  ))}
                </div>

                {/* Final Result */}
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: workflowSteps.length * 0.2 + 0.5, duration: 0.8 }}
                  className="text-center mt-12"
                >
                  <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-3xl p-8 border-2 border-primary/20">
                    <motion.div
                      animate={{
                        scale: [1, 1.05, 1],
                        rotate: [0, 2, -2, 0]
                      }}
                      transition={{
                        duration: 4,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                      className="w-24 h-24 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center mx-auto mb-6"
                    >
                      <Zap className="w-12 h-12 text-white" />
                    </motion.div>
                    <h3 className="text-3xl font-bold mb-4 bg-gradient-hero bg-clip-text text-transparent">
                      High-Converting Content Delivered
                    </h3>
                    <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                      Your perfectly optimized, human-like content is ready to dominate search rankings and drive real business results.
                    </p>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>


        </div>
      </section>
    </div>
  );
};