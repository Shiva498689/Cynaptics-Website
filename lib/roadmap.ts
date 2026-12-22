import type { Link } from "@/db/schema";

/* The learning path on /roadmap, from the club's own guide. `about` is the line in a step's box on the map. */

type Resource = Link & { kind: string; opinion: string; focus: string };
export type Step = {
  id: string; title: string; short: string; about: string;
  why: string; focus: string; later: string;
  steps: { text: string; link?: Link }[];
  build: string; done: string; resources: Resource[];
};

const yt = "https://youtu.be/";
const list = "https://www.youtube.com/playlist?list=";
const pytorch = "https://docs.pytorch.org/tutorials/beginner/";

export const LEVELS: Step[] = [
  {
    id: "python", title: "Python basics", short: "Python", about: "Write short programs with lists, loops and functions",
    why: "Everything after this is written in Python. You need enough to write short programs in a notebook, not to become a software engineer first.",
    focus: "Variables, conditions, lists, dictionaries, loops and functions.",
    later: "Classes, decorators, web frameworks, and competitive programming.",
    steps: [
      { text: "Open Google Colab and run your first line. There is nothing to install.", link: { label: "Google Colab", href: "https://colab.research.google.com/" } },
      { text: "Watch the parts on strings, variables, conditions, lists, loops and functions. Pause after each one and type it yourself.", link: { label: "Learn Python for Beginners", href: `${yt}VKMMqojw9OY` } },
      { text: "Do Kaggle's Python lessons until loops and functions feel ordinary.", link: { label: "Kaggle Python", href: "https://www.kaggle.com/learn/python" } },
    ],
    build: "Split a shared bill. Asha paid Rs. 180, Ravi Rs. 60 and Ali nothing. Write a function that says who gets money back and who owes it, then try it with four friends.",
    done: "You can write that function without looking anything up except names.",
    resources: [
      { label: "Learn Python for Beginners, Visually Explained", href: `${yt}VKMMqojw9OY`, kind: "Video", opinion: "The gentlest start we know. It shows what each line does instead of only saying it.", focus: "Strings, variables, conditions, lists, loops and functions. You don't need the whole video." },
      { label: "Kaggle Learn: Python", href: "https://www.kaggle.com/learn/python", kind: "Exercises", opinion: "Short lessons, and the exercises check your answer straight away. Best used right after the video.", focus: "Functions, lists and loops. Do every exercise, skip none." },
      { label: "CS50's Introduction to Programming with Python", href: "https://cs50.harvard.edu/python/", kind: "Full course", opinion: "The most thorough of the three, and longer than you need for ML. Take it if you want to be good at programming itself.", focus: "The problem sets. They teach more than the lectures." },
    ],
  },
  {
    id: "data", title: "Working with data", short: "Data", about: "Load a real dataset, clean it and plot what it shows",
    why: "Most of the work in a real project is loading, cleaning and looking at data. A model trained on data you never looked at will surprise you, and not in a good way.",
    focus: "Loading a table, filtering, grouping, and drawing a plot that answers a question.",
    later: "Learning every pandas function, and making charts pretty.",
    steps: [
      { text: "Work through the NumPy and pandas parts, running each notebook as you watch.", link: { label: "Zero to Pandas", href: `${list}PLyMom0n-MBrpzC91Uo560S4VbsiLYtCwo` } },
      { text: "Practise selecting, grouping and sorting.", link: { label: "Kaggle Pandas", href: "https://www.kaggle.com/learn/pandas" } },
      { text: "Download day.csv, where each row is one day of bike rentals. You will use it again in the next level.", link: { label: "Bike Sharing dataset", href: "https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset" } },
    ],
    build: "Compare rentals on working days and other days, plot them over time, and write three sentences on the pattern you see.",
    done: "Given a new CSV, you can say what is in it and what looks wrong within half an hour.",
    resources: [
      { label: "Data Analysis with Python: Zero to Pandas, Jovian", href: `${list}PLyMom0n-MBrpzC91Uo560S4VbsiLYtCwo`, kind: "Video course", opinion: "Long, but it goes from arrays to a complete project, and many of us learned from it.", focus: "NumPy, pandas and the final project. Speed through the rest." },
      { label: "Kaggle Learn: Pandas", href: "https://www.kaggle.com/learn/pandas", kind: "Exercises", opinion: "The quickest way to stop fearing pandas.", focus: "Grouping and sorting, which you will use every week." },
      { label: "Python Data Science Handbook", href: "https://jakevdp.github.io/PythonDataScienceHandbook/", kind: "Free book", opinion: "A reference, not a story. Reading it from start to end is a slow way to learn.", focus: "Look things up in the NumPy, pandas and Matplotlib chapters when you get stuck." },
    ],
  },
  {
    id: "ml", title: "Classical machine learning", short: "Classical ML", about: "Train models on tables and test them on unseen data",
    why: "This is where you learn to judge a model fairly, and that skill carries over to everything later. On tables of data, these methods still often beat neural networks.",
    focus: "Splitting data properly, comparing with a simple baseline, overfitting, and decision trees.",
    later: "Proving every algorithm, and collecting ten more of them.",
    steps: [
      { text: "Watch 08:45 to 30:57 for features, targets and what training means.", link: { label: "Machine Learning for Everybody", href: `${yt}i_LwzRVP7bg?t=525` } },
      { text: "Do lessons 1 to 5, which fit a decision tree and measure its error.", link: { label: "Kaggle Intro to Machine Learning", href: "https://www.kaggle.com/learn/intro-to-machine-learning" } },
      { text: "Go on to linear models, random forests and gradient boosting with scikit-learn.", link: { label: "Zero to GBMs", href: `${list}PLyMom0n-MBrq-KvGy4TSEa3PQnZ03OoM6` } },
    ],
    build: "Predict tomorrow's bike rentals using only what you know tonight. Train on the earliest 60% of days, choose a model on the next 20%, and test once on the last 20%. Compare it with always guessing the median.",
    done: "You can explain why the columns casual and registered must be left out, and whether your model really beat the median.",
    resources: [
      { label: "Kaggle Learn: Intro to Machine Learning", href: "https://www.kaggle.com/learn/intro-to-machine-learning", kind: "Exercises", opinion: "You train a real model on the first day. It is light on reasons, so follow it with one of the two below.", focus: "Validation, underfitting and overfitting." },
      { label: "Machine Learning with Python: Zero to GBMs, Jovian", href: `${list}PLyMom0n-MBrq-KvGy4TSEa3PQnZ03OoM6`, kind: "Video course", opinion: "Our pick for the main course of this level. Practical, and it ends at gradient boosting, which wins most contests on tables.", focus: "Random forests and gradient boosting. Redo the notebooks on your own data." },
      { label: "An Introduction to Statistical Learning", href: "https://www.statlearning.com/", kind: "Free book", opinion: "The best explanation of why these methods work. Hard as a first contact, excellent as a second.", focus: "Chapters 2, 5 and 8: the basic trade-off, validation and trees." },
    ],
  },
  {
    id: "networks", title: "Neural networks", short: "Neural networks", about: "See how a network learns by reducing its own error",
    why: "Before you use a framework, know what it does for you. The idea fits in one sentence: measure the error, find which way each weight should move, and take a small step.",
    focus: "Loss, gradient and learning rate. These three words come back at every later step.",
    later: "New architectures, and the full matrix calculus.",
    steps: [
      { text: "Watch the first four chapters. Follow one handwritten digit from its pixels to the ten scores.", link: { label: "3Blue1Brown, Neural networks", href: `${list}PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi` } },
      { text: "Train small networks in the browser. Raise the learning rate until it breaks, then say why.", link: { label: "TensorFlow Playground", href: "https://playground.tensorflow.org/" } },
      { text: "Build the same thing in code, line by line. This one takes effort, and it is worth it.", link: { label: "Karpathy, Zero to Hero", href: "https://karpathy.ai/zero-to-hero.html" } },
    ],
    build: "Write a network with one hidden layer in plain NumPy and train it on two classes of points. Plot the loss. It should come down, with some noise.",
    done: "You can explain to a friend, without notes, how one weight gets updated.",
    resources: [
      { label: "Neural networks, 3Blue1Brown", href: `${list}PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi`, kind: "Video", opinion: "Nothing else makes the idea this clear. It is easy to feel you understood it, so test yourself afterwards.", focus: "The first four chapters." },
      { label: "TensorFlow Playground", href: "https://playground.tensorflow.org/", kind: "Interactive", opinion: "An hour of playing here saves you days of guessing later.", focus: "What the learning rate, the depth and noise each do to the loss." },
      { label: "Neural Networks: Zero to Hero, Andrej Karpathy", href: "https://karpathy.ai/zero-to-hero.html", kind: "Video course", opinion: "The best deep course on this list, and the hardest. If the first lecture feels too fast, finish level 5 and come back.", focus: "The first lecture, micrograd. Type everything yourself." },
    ],
  },
  {
    id: "pytorch", title: "Deep learning with PyTorch", short: "PyTorch", about: "Build and train your own image classifier in code",
    why: "PyTorch is what we use in the club and what most research code is written in. After this level you can read other people's projects and change them.",
    focus: "Tensor shapes, the training loop, and looking at the mistakes your model makes.",
    later: "Several GPUs, Lightning, and learning TensorFlow as well.",
    steps: [
      { text: "Go through tensors, data, the model, the training loop, and saving. Open each page in Colab.", link: { label: "PyTorch, Learn the Basics", href: `${pytorch}basics/intro.html` } },
      { text: "Write the training loop again from memory. Everyone gets it wrong the first time.", link: { label: "Learn PyTorch for Deep Learning", href: "https://www.learnpytorch.io/" } },
      { text: "Pick one of the three directions on the map once your classifier works." },
    ],
    build: "Train a clothing classifier on FashionMNIST. Show five pictures it gets wrong, find two classes it confuses, and test one change that might fix it.",
    done: "You can point to the line that computes the gradients and the line that uses them, and you can fix a shape error without panic.",
    resources: [
      { label: "Learn the Basics, PyTorch", href: `${pytorch}basics/intro.html`, kind: "Tutorial", opinion: "Official, short and up to date. A little dry, but nothing in it is wasted.", focus: "Start with Tensors if this is your first framework." },
      { label: "Learn PyTorch for Deep Learning, Daniel Bourke", href: "https://www.learnpytorch.io/", kind: "Free book", opinion: "Slower and friendlier than the official tutorial, with many exercises. Choose this one if you study alone.", focus: "Workflow, classification and computer vision, in that order." },
      { label: "Practical Deep Learning for Coders, fast.ai", href: "https://course.fast.ai/", kind: "Full course", opinion: "It starts with a working model and explains it afterwards. Some of us love that, others want the basics first.", focus: "The first lessons, and its habit of building something every week." },
    ],
  },
];

/** Where the path splits after level 5. Each is optional; one is enough. */
export const BRANCHES: Step[] = [
  {
    id: "vision", title: "Computer vision", short: "Vision", about: "Teach models to recognise what is in a photo",
    why: "Choose this if you want to work with photos, video, satellites or robots. Results are easy to see, so it is a friendly first direction.",
    focus: "Convolutions, starting from a trained model, and augmentation.",
    later: "Training a large model from zero.",
    steps: [
      { text: "Click through a small network and watch what each layer sees.", link: { label: "CNN Explainer", href: "https://poloclub.github.io/cnn-explainer/" } },
      { text: "Follow the tutorial that tells ants from bees with a model someone else trained.", link: { label: "Transfer learning", href: `${pytorch}transfer_learning_tutorial.html` } },
    ],
    build: "Replace the ants and bees with two kinds of objects on campus. Ask a friend to take the test photos in another building.",
    done: "You know why the friend's photos score lower than yours, and what you would do about it.",
    resources: [
      { label: "CNN Explainer", href: "https://poloclub.github.io/cnn-explainer/", kind: "Interactive", opinion: "The clearest picture of a convolution there is.", focus: "One filter, followed from input to output." },
      { label: "CS231n course notes, Stanford", href: "https://cs231n.github.io/", kind: "Notes", opinion: "Older than the newest models, and still the best written notes on the foundations.", focus: "Convolutional networks and transfer learning." },
    ],
  },
  {
    id: "language", title: "Language models", short: "Language", about: "Learn how chatbots work and tune one yourself",
    why: "Choose this if chatbots, search and agents interest you. Calling an API is easy. Knowing why the answer is wrong needs what is below.",
    focus: "Tokens, attention, and measuring output instead of trusting a good demo.",
    later: "Prompt tricks, and every new agent framework.",
    steps: [
      { text: "Change one word of a prompt and compare the odds of the next token.", link: { label: "Transformer Explainer", href: "https://poloclub.github.io/transformer-explainer/" } },
      { text: "Learn to load, run and fine-tune open models.", link: { label: "Hugging Face LLM Course", href: "https://huggingface.co/learn/llm-course" } },
    ],
    build: "Run an English sentiment model on English and on Hinglish reviews. Count where it fails, then fine-tune it and count again.",
    done: "You can explain what attention adds up, and you have a test set you trust.",
    resources: [
      { label: "Hugging Face LLM Course", href: "https://huggingface.co/learn/llm-course", kind: "Full course", opinion: "The most useful one for projects. You work with the tools people really use.", focus: "The early chapters, up to fine-tuning." },
      { label: "Let's build GPT, Andrej Karpathy", href: `${yt}kCc8FmEb1nY`, kind: "Video", opinion: "A small GPT written from an empty file. Watch it after you are at ease with PyTorch, or it will wash over you.", focus: "Self-attention. Pause and predict every shape." },
    ],
  },
  {
    id: "rl", title: "Reinforcement learning", short: "Reinforcement", about: "Train agents that improve through trial and reward",
    why: "Choose this if you like games, control and robots. Our xTerra gold came from here. It is the least forgiving of the three, so be patient.",
    focus: "States, actions, rewards, and always comparing with a random agent.",
    later: "Large environments, until a tiny one works.",
    steps: [
      { text: "Read unit 1 for the vocabulary, then train an agent on FrozenLake in unit 2.", link: { label: "Deep RL Course", href: "https://huggingface.co/learn/deep-rl-course/en/unit0/introduction" } },
      { text: "Read the matching chapters of the book as you go.", link: { label: "Sutton and Barto", href: "http://incompleteideas.net/book/the-book-2nd.html" } },
    ],
    build: "Play 100 games of FrozenLake with your agent and 100 with a random one, and compare the wins.",
    done: "You can say what the agent is rewarded for, and how it might cheat.",
    resources: [
      { label: "Deep RL Course, Hugging Face", href: "https://huggingface.co/learn/deep-rl-course/en/unit0/introduction", kind: "Full course", opinion: "Hands-on from the first unit, which this subject badly needs.", focus: "Units 1 and 2 before anything with deep in its name." },
      { label: "Reinforcement Learning: An Introduction, Sutton and Barto", href: "http://incompleteideas.net/book/the-book-2nd.html", kind: "Free book", opinion: "The book everyone cites, and it is readable. Heavy going without code beside it.", focus: "Chapters 1 to 6." },
    ],
  },
];
