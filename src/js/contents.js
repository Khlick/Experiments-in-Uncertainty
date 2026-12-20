// Order here determines reading order. Keep IDs stable so bookmarks survive moves.
const planned = (id,title,question) => ({id,title,question,lessons:[]});

export const parts = [
  {
    id: 'observation',
    title: 'Observation',
    question: 'How do we describe the world around us?',
    chapters: [
      {
        id: 'seeing',
        title: 'Seeing data',
        question: 'What if two very different datasets share the same summary statistics?',
        lessons: [{ title: 'What can an average hide?', href: 'seeing-data.html' }]
      },
      {
        id: 'chance',
        title: 'Understanding chance',
        question: 'How often would chance alone produce a result like ours?',
        lessons: [{ title: 'When is a coin toss a good model?', href: 'chance.html' }]
      },
      {
        id: 'distributions',
        title: 'Probability distributions',
        question: 'What connects the number of defects in a rod to the distance between them?',
        lessons: [{ title: 'How far until the first defect?', href: 'distributions.html' }]
      },
      {
        id: 'experimental-design',
        title: 'Designing experiments',
        question: 'How could we tell whether a treatment worked or the groups differed from the start?',
        lessons: [
          { title: 'Which lubricant would you choose?', href: 'experiments.html' },
          { title: 'Are 300 cells 300 replicates?', href: 'units.html' }
        ]
      }
    ]
  },
  {
    id: 'inference',
    title: 'Inference',
    question: 'What can we learn from incomplete information?',
    chapters: [
      {
        id: 'sampling',
        title: 'Learning from samples',
        question: 'How much would an estimate change if we repeated the study?',
        lessons: [
          { title: 'The central limit theorem', href: 'clt.html' },
          { title: 'What did a typical UCLA employee earn?', href: 'pay.html' },
          { title: 'Uncertainty in a measurement', href: 'uncertainty.html' },
          { title: 'Who was at risk?', href: 'snow.html' }
        ]
      },
      {
        id: 'comparisons',
        title: 'Comparing experiments',
        question: 'How can we tell a meaningful difference from sampling variation?',
        lessons: [
          { title: 'How different are the groups?', href: 'comparisons.html' },
          { title: 'Would you change the process?', href: 'decisions.html' },
          { title: 'What counts as one observation?', href: 'design.html' }
        ]
      },
      {
        id: 'relationships',
        title: 'Finding relationships',
        question: 'When can one measurement help us predict another?',
        lessons: [
          { title: 'How well does a straight line fit?', href: 'relationships.html' },
          { title: 'Can both slopes be positive?', href: 'grouping.html' },
          { title: 'Can zero correlation hide a relationship?', href: 'nonlinear.html' },
          { title: 'Will the curve predict a new reading?', href: 'prediction.html' }
        ]
      },
      {
        id: 'bayesian',
        title: 'Bayesian inference',
        question: 'How should a new observation change what we believe?',
        lessons: [{ title: 'What does a positive test tell us?', href: 'bayes.html' }]
      }
    ]
  },
  {
    id: 'space-time',
    title: 'Space and time',
    question: 'What changes when observations are close together in space or time?',
    chapters: [
      {
        id:'time-series',title:'Spectral analysis of time series',
        question:'Which peaks in a Fourier spectrum remain significant when we account for autocorrelation?',
        lessons:[
          {title:'Is there a clock inside the day?',href:'fourier.html'},
          {title:'Where does the power go between bins?',href:'welch.html'},
          {title:'Which peaks rise above the noise?',href:'fuji.html'}
        ]
      },
      planned('spatial','Spatial statistics',
        'How can we estimate uncertainty in an image when neighboring pixels are correlated?'),
      planned('spatiotemporal','Spatial and temporal clustering',
        'Do events cluster in space and time more often than we would expect by chance?')
    ]
  },
  {
    id: 'computation',
    title: 'Computation',
    question: 'How do we calculate an answer and judge its accuracy?',
    chapters: [
      {
        id:'programming', title:'Scientific computing and numerical error',
        question:'How can we tell whether a surprising measurement comes from the sensor or the calculation?',
        lessons:[
          {title:'How much energy passed the rotor?',href:'computing.html'},
          {title:'Where did the last digit go?',href:'precision.html'}
        ]
      },
      {
        id:'approximation', title:'Interpolation and numerical calculus',
        question:'How much of a robot’s motion can we recover from a few position readings?',
        lessons:[
          {title:'What happened between measurements?',href:'interpolation.html'},
          {title:'How fast was it moving?',href:'differentiation.html'},
          {title:'How far did it travel?',href:'integration.html'}
        ]
      },
      {
        id:'linear-algebra',title:'Numerical linear algebra and least squares',
        question:'How do we estimate the loads on a spring system when the measurements disagree?',
        lessons:[
          {title:'Where will the springs settle?',href:'linear-algebra.html'},
          {title:'What force produced these readings?',href:'least-squares.html'}
        ]
      },
      {
        id:'roots', title:'Iteration and nonlinear equations',
        question:'Why can two starting points lead to different roots, a cycle or no solution?',
        lessons:[{title:'When does the robot turn around?',href:'roots.html'}]
      },
      {
        id:'optimization',title:'Numerical optimization',
        question:'How does the lightest feasible beam change as we tighten the limit on deflection?',
        lessons:[{title:'How light can we make a beam?',href:'optimization.html'}]
      },
      {
        id:'ode', title:'Numerical differential equations',
        question:'How finely must we divide space and time to predict the cooling of a metal plate?',
        lessons:[
          {title:'Can a cooling part get hotter?',href:'cooling.html'},
          {title:'How fast does the center cool?',href:'diffusion.html'}
        ]
      },
      {
        id:'simulation', title:'Monte Carlo methods',
        question:'How much can we learn from a simulation when successive samples depend on each other?',
        lessons:[
          {title:'What if the clock is uncertain?',href:'monte-carlo.html'},
          {title:'How much information is in a chain?',href:'mcmc.html'}
        ]
      }
    ]
  }
];

// Keep bookmarks to topics that became sections within broader chapters.
export const formerChapters = {
  estimation: 'sampling', testing: 'comparisons', power: 'comparisons',
  variance: 'comparisons', categorical: 'comparisons', communication: 'comparisons',
  regression: 'relationships', information: 'relationships',
  rhythms: 'time-series', fourier: 'time-series', 'dependent-bootstrap': 'time-series',
  'mt-fuji': 'time-series', 'image-bootstrap': 'spatial',
  algorithms: 'programming', stability: 'programming',
  quadrature: 'approximation', differentiation: 'approximation',
  'linear-systems': 'linear-algebra', 'least-squares': 'linear-algebra',
  iteration: 'roots', multivariable: 'optimization', constraints: 'optimization',
  pde: 'ode', spectral: 'ode', mcmc: 'simulation'
};
