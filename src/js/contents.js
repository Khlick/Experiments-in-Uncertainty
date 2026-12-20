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
        lessons: [{ title: 'Which lubricant would you choose?', href: 'experiments.html' }]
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
          { title: 'Uncertainty in a measurement', href: 'uncertainty.html' }
        ]
      },
      {
        id: 'comparisons',
        title: 'Comparing experiments',
        question: 'How can we tell a meaningful difference from sampling variation?',
        lessons: [
          { title: 'How different are the groups?', href: 'comparisons.html' },
          { title: 'What counts as one observation?', href: 'design.html' }
        ]
      },
      {
        id: 'relationships',
        title: 'Finding relationships',
        question: 'When can one measurement help us predict another?',
        lessons: [
          { title: 'How well does a straight line fit?', href: 'relationships.html' },
          { title: 'Can zero correlation hide a relationship?', href: 'nonlinear.html' }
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
      planned('time-series','Spectral analysis of time series',
        'Which peaks in a Fourier spectrum remain significant when we account for autocorrelation?'),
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
      planned('programming','Scientific computing and numerical error',
        'How can we tell whether a surprising measurement comes from the sensor or the calculation?'),
      {
        id:'approximation', title:'Interpolation and numerical calculus',
        question:'How much of a robot’s motion can we recover from a few position readings?',
        lessons:[
          {title:'What happened between measurements?',href:'interpolation.html'},
          {title:'How fast was it moving?',href:'differentiation.html'},
          {title:'How far did it travel?',href:'integration.html'}
        ]
      },
      planned('linear-algebra','Numerical linear algebra and least squares',
        'How do we estimate the loads on a spring system when the measurements disagree?'),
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
      planned('ode','Numerical methods for differential equations',
        'How finely must we divide space and time to predict the cooling of a metal plate?'),
      planned('simulation','Monte Carlo methods',
        'How do we judge the accuracy of an estimate when successive simulations are correlated?')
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
