// Order here determines reading order. Keep IDs stable so bookmarks survive moves.

export const parts = [
  {
    id: 'observation',
    title: 'Observation',
    question: 'How do we describe the world around us?',
    chapters: [
      {
        id: 'seeing',
        title: 'Seeing data',
        question: 'What can a graph reveal that an average hides?',
        lessons: [{ title: 'Descriptive statistics', href: 'seeing-data.html' }]
      },
      {
        id: 'chance',
        title: 'Understanding chance',
        question: 'How often could chance alone produce a result this extreme?',
        lessons: [{ title: 'Events and probability', href: 'chance.html' }]
      },
      {
        id: 'distributions',
        title: 'Probability distributions',
        question: 'How can we predict the number of defects or the distance to the next one?',
        lessons: [{ title: 'Distribution models', href: 'distributions.html' }]
      },
      {
        id: 'experimental-design',
        title: 'Designing experiments',
        question: 'How can we separate a treatment effect from differences that were there all along?',
        lessons: [
          { title: 'Randomization and blocking', href: 'experiments.html' },
          { title: 'Replication and study design', href: 'units.html' }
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
        question: 'How much can one sample tell us about a population?',
        lessons: [
          { title: 'Central limit theorem', href: 'clt.html' },
          { title: 'Payroll sampling', href: 'pay.html' },
          { title: 'Bootstrap intervals', href: 'uncertainty.html' },
          { title: 'Populations at risk', href: 'snow.html' }
        ]
      },
      {
        id: 'comparisons',
        title: 'Comparing experiments',
        question: 'Is the difference large enough to matter and too large to explain by chance alone?',
        lessons: [
          { title: 'Group comparisons', href: 'comparisons.html' },
          { title: 'Effect size and power', href: 'decisions.html' },
          { title: 'Paired designs', href: 'design.html' }
        ]
      },
      {
        id: 'relationships',
        title: 'Finding relationships',
        question: 'When does a pattern in our data help us predict a new observation?',
        lessons: [
          { title: 'Linear regression', href: 'relationships.html' },
          { title: 'Simpson’s paradox', href: 'grouping.html' },
          { title: 'Nonlinear dependence', href: 'nonlinear.html' },
          { title: 'Model selection', href: 'prediction.html' }
        ]
      },
      {
        id: 'bayesian',
        title: 'Bayesian inference',
        question: 'How much should a positive test change our estimate of risk?',
        lessons: [{ title: 'Bayesian updating', href: 'bayes.html' }, {title:'Model checking',href:'checking.html'}]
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
        question: 'Which rhythms can we distinguish from correlated noise?',
        lessons:[
          {title: 'Fourier analysis',href:'fourier.html'},
          {title: 'Windowing and power',href:'welch.html'},
          {title: 'Spectral bootstrapping',href:'fuji.html'},
          {title:'The color of darkness',href:'darkness.html'},
          {title:'Detecting a single photon',href:'photon.html'}
        ]
      },
      {
        id:'spatial', title:'Spatial statistics',
        question: 'How does proximity change what we can learn from a map or an image?',
        lessons:[
          {title: 'Nearest neighbors',href:'spatial.html'},
          {title: 'Spatial sampling and the block bootstrap',href:'image-bootstrap.html'},
          {title:'Computational imaging and uncertainty',href:'imaging.html'}
        ]
      },
      {
        id:'spatiotemporal',title:'Spatial and temporal clustering',
        question: 'Do events cluster in time as well as in space?',
        lessons:[{title: 'Space–time clusters',href:'clustering.html'},{title:'Clustering calcium signals',href:'calcium.html'}]
      }
    ]
  },
  {
    id: 'computation',
    title: 'Computation',
    question: 'How do we calculate an answer and judge its accuracy?',
    chapters: [
      {
        id:'programming', title:'Scientific computing and numerical error',
        question: 'Did the sensor introduce the error, or did our calculation?',
        lessons:[
          {title: 'Algorithms and state machines',href:'computing.html'},
          {title: 'Floating-point error',href:'precision.html'}
        ]
      },
      {
        id:'approximation', title:'Interpolation and numerical calculus',
        question: 'How much motion can we reconstruct from a few position readings?',
        lessons:[
          {title: 'Interpolation',href:'interpolation.html'},
          {title: 'Differentiation',href:'differentiation.html'},
          {title: 'Integration',href:'integration.html'}
        ]
      },
      {
        id:'linear-algebra',title:'Numerical linear algebra and least squares',
        question: 'How can we infer forces when the measurements disagree?',
        lessons:[
          {title: 'Linear systems',href:'linear-algebra.html'},
          {title: 'Least squares',href:'least-squares.html'}
        ]
      },
      {
        id:'roots', title:'Iteration and nonlinear equations',
        question: 'When will repeated approximations lead us to a root?',
        lessons:[{title: 'Root finding',href:'roots.html'}]
      },
      {
        id:'optimization',title:'Numerical optimization',
        question: 'How light can a beam be while meeting its deflection limit?',
        lessons:[{title: 'Constrained optimization',href:'optimization.html'}]
      },
      {
        id:'ode', title:'Numerical differential equations',
        question: 'How can we tell whether a prediction fails because of the time step or the physics?',
        lessons:[
          {title: 'Time stepping',href:'cooling.html'},
          {title: 'Heat diffusion',href:'diffusion.html'},
          {title: 'Orbital trajectories',href:'orbits.html'}
        ]
      },
      {
        id:'simulation', title:'Monte Carlo methods',
        question: 'How precise is a simulation when successive draws depend on each other?',
        lessons:[
          {title: 'Monte Carlo estimation',href:'monte-carlo.html'},
          {title: 'Markov chains and MCMC',href:'mcmc.html'}
        ]
      }
    ]
  },
  {
    id:'learning',
    title:'Learning from Data',
    question:'When should yesterday’s evidence change tomorrow’s decision?',
    chapters:[
      {
        id:'generalization', title:'Generalization',
        question:'Which model will predict next week’s measurements?',
        lessons:[{title:'Validation and overfitting',href:'generalization.html',experiment:'experiment'}]
      },
      {
        id:'classification', title:'Classification',
        question:'Which alarms should we investigate when we can’t check them all?',
        lessons:[{title:'Precision and recall',href:'classification.html',experiment:'dispatch'}]
      },
      {
        id:'calibration', title:'Calibration and uncertainty',
        question:'When a model predicts a 12% risk, how often does the event happen?',
        lessons:[{title:'Reliability diagrams',href:'calibration.html',experiment:'experiment'}]
      },
      {
        id:'anomaly', title:'Anomaly detection',
        question:'How can we tell a warning sign from a harmless change?',
        lessons:[{title:'Anomaly detection',href:'anomaly.html',experiment:'experiment'}]
      },
      {
        id:'deployment', title:'Decisions under drift',
        question:'Would you keep using the same rule if conditions changed?',
        lessons:[{title:'AI triage and deployment costs',href:'deployment.html',experiment:'experiment'}]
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
