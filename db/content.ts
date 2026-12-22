import type { achievements, events, inductions, members, posts, projects, roadmaps } from "./schema";

const org = "https://github.com/CynapticsAI";

export const ACHIEVEMENTS: (typeof achievements.$inferInsert)[] = [
  {
    slug: "devrev-2023-agent", position: 10, label: "DevRev", placing: "Silver medal",
    summary: "Silver in DevRev’s challenge, for a language model that works out which software tools to call, and in what order, to answer a plain-English request.",
    photo: "/photos/hall/devrev-agent.webp", photoAlt: "Drawing of a request passing through three tools chosen from a larger set.",
    title: "AI Agent 007", event: "Inter IIT Tech Meet 12.0", host: "IIT Madras",
    heldOn: "2023-12-15", dateLabel: "December 2023", medal: "silver", partner: "DevRev",
    problem: "Give a language model a changing set of tools and have it choose which to call, in what order, with what arguments.",
    result: "Second place in the high-prep category.",
    team: ["Krish Agrawal", "Rupal Shah", "Yatharth Gupta", "Vishnu Jaddipal", "Devanshi Chhatbar", "Prachi Patil", "Srujan", "Soham Pandit"],
    links: [{ label: "Code and report", href: `${org}/DevRev_InterIIT_2024` }], sourceUrl: `${org}/DevRev_InterIIT_2024`,
  },
  {
    slug: "adobe-2023", position: 11, label: "Adobe", placing: "Bronze medal",
    summary: "Bronze in Adobe’s challenge, for two models: one predicts how many likes a post will get, the other writes the post.",
    photo: "/photos/hall/adobe-behaviour.webp", photoAlt: "Drawing of a social post beside a chart of predicted likes.",
    title: "Behaviour Simulation Challenge", event: "Inter IIT Tech Meet 12.0", host: "IIT Madras",
    heldOn: "2023-12-15", dateLabel: "December 2023", medal: "bronze", partner: "Adobe",
    problem: "Predict how many likes a post will receive, and write the post that a given set of metadata describes.",
    result: "Third place in the mid-prep category.",
    team: ["Madhav Kadam", "G Aakash", "Arnav Jain", "Bharat Kaurav", "Lovely Bhardwaj", "Abhinav Gangil"],
    links: [{ label: "Code", href: `${org}/Adobe-Behaviour-Simulation-Challenge` }], sourceUrl: `${org}/Adobe-Behaviour-Simulation-Challenge`,
  },
  {
    slug: "adobe-2025", position: 7, label: "Adobe", placing: "Silver medal",
    summary: "Silver in Adobe’s challenge, for a mobile-friendly image editor where you drag, erase, relight and insert 3D-aware objects using open-source AI.",
    photo: "/photos/hall/lumos.webp", photoAlt: "The title card of the LUMOS demo video, white lettering on red.",
    title: "Adobe LUMOS, the image editor of 2030", event: "Inter IIT Tech Meet 14.0", host: "IIT Patna",
    heldOn: "2025-12-15", dateLabel: "December 2025", medal: "silver", partner: "Adobe",
    problem: "Imagine how image editing changes when phones and AI assistance, rather than desktop tools, do most of the work.",
    result: "A working editor with prompt-based retouching, automatic style transfer, and object insertion that rebuilds the object in 3D first.",
    team: ["Shreeyut Maheshwari", "Khush Kumar Singh", "Ishita Saxena", "Niyati Mishra", "Garv Jain", "Divanshi Mehta"],
    links: [{ label: "Watch the demo", href: "https://youtu.be/i-tt5Jt7GBY" }, { label: "Code", href: `${org}/Adobe_InterIIT_14` }], sourceUrl: `${org}/Adobe_InterIIT_14`,
  },
  {
    slug: "ebullient-2025", position: 6, label: "Ebullient", placing: "Gold medal",
    summary: "Gold in Ebullient Securities’ challenge, shared with IIT Dharwad, for a trading strategy that learns from second-by-second market data and closes every position by the end of the day.",
    photo: "/photos/hall/ebullient.webp", photoAlt: "Drawing of a price chart with a buy and a sell marked, above a rising line of returns.",
    title: "Ebullient Securities challenge", event: "Inter IIT Tech Meet 14.0", host: "IIT Patna",
    heldOn: "2025-12-15", dateLabel: "December 2025", medal: "gold", partner: "Ebullient Securities",
    problem: "Trade two unnamed instruments within the day, from hundreds of masked features, without looking ahead and with losses kept small.",
    result: "Joint first place with IIT Dharwad in a high-prep problem statement.",
    sourceUrl: "",
  },
  {
    slug: "isro-2025", position: 9, label: "ISRO", placing: "Bronze medal",
    summary: "Bronze in ISRO’s challenge: ask a satellite image a question in plain language and get a caption, an answer or a location.",
    photo: "/photos/hall/geonli.webp", photoAlt: "Drawing of a satellite tile with one building located by a box.",
    title: "GeoNLI", event: "Inter IIT Tech Meet 14.0", host: "IIT Patna",
    heldOn: "2025-12-15", dateLabel: "December 2025", medal: "bronze", partner: "ISRO",
    problem: "Let people question satellite images in plain language: describe the scene, answer questions, locate objects.",
    result: "Bronze for IIT Indore, with vision-language models fine-tuned separately for captioning, question answering and grounding.",
    links: [{ label: "Code", href: `${org}/ISRO_InterIIT_14` }], sourceUrl: "",
  },
  {
    slug: "jilo-2025", position: 8, label: "Jilo Health", placing: "Silver medal",
    summary: "Silver in Jilo Health’s challenge, for a working healthcare solution designed and built in about 12 hours.",
    photo: "/photos/hall/jilo.webp", photoAlt: "Drawing of a medical cross and a pulse line inside a clock face.",
    title: "Jilo Health challenge", event: "Inter IIT Tech Meet 14.0", host: "IIT Patna",
    heldOn: "2025-12-15", dateLabel: "December 2025", medal: "silver", partner: "Jilo Health",
    problem: "Build a working healthcare solution during the meet itself.",
    result: "Finished in about 12 hours.",
    sourceUrl: "",
  },
  {
    slug: "xterra-2026", position: 4, label: "xTerra", placing: "Gold medal",
    summary: "Gold in xTerra Robotics’ challenge: teach a four-legged robot on wheels to run fast over rough ground without seeing it, using reinforcement learning.",
    photo: "/photos/hall/xterra.webp", photoAlt: "Drawing of a four-legged robot on wheels crossing a bump, above the joint and motion signals it runs on.",
    title: "High-speed blind locomotion", event: "Inter IIT Tech Meet 15.0", host: "IIT Guwahati",
    heldOn: "2026-12-14", dateLabel: "December 2026", medal: "gold", partner: "xTerra Robotics",
    problem: "Train a control policy for the DHAV-Hy robot with no cameras or LiDAR, only joint readings and a motion sensor. It has to clear obstacles of about 10 cm, carry 10 kg and stay up after a hard sideways push.",
    result: "First place in a mid-prep problem statement, where a timed 100 m run on the real robot counted most.",
    sourceUrl: "https://mediawala.in/inter-iit-tech-meet-15-0-iit-indore/",
  },
  {
    slug: "rime-2026", position: 5, label: "Rime", placing: "Silver medal",
    summary: "Silver in Rime’s challenge: Indian-language speech that copes with scarce data, voice cloning across languages and mixed Hindi-English text.",
    photo: "/photos/hall/rime.webp", photoAlt: "Drawing of a sound wave passing from one speaker to another.",
    title: "Voice AI for Indian languages", event: "Inter IIT Tech Meet 15.0", host: "IIT Guwahati",
    heldOn: "2026-12-14", dateLabel: "December 2026", medal: "silver", partner: "Rime",
    problem: "Take on four gaps in Indian voice technology: clean data, cloning a voice across languages, reading Hinglish, IDs and amounts aloud, and judging quality automatically.",
    result: "Second place in a high-prep problem statement.",
    sourceUrl: "https://mediawala.in/inter-iit-tech-meet-15-0-iit-indore/",
  },

  // Whole meets: the institute's result, with what the club's teams added to it.
  {
    slug: "meet-12", position: 3, shelf: "meet", label: "Tech Meet 12.0", placing: "Seventh overall",
    summary: "IIT Indore finished seventh overall at IIT Madras, with one gold, one silver and two bronzes. Club teams won the DevRev silver and the Adobe bronze.",
    photo: "/photos/inter-iit-2023.jpg", photoAlt: "IIT Indore students stand behind four Inter IIT Tech Meet trophies.",
    title: "Inter IIT Tech Meet 12.0", event: "Inter IIT Tech Meet 12.0", host: "IIT Madras",
    heldOn: "2023-12-28", dateLabel: "December 2023", medal: "gold", partner: "Inter IIT Tech Meet",
    problem: "", result: "1 gold, 1 silver, 2 bronze.", sourceUrl: "",
  },
  {
    slug: "meet-14", position: 2, shelf: "meet", label: "Tech Meet 14.0", placing: "Third overall",
    summary: "IIT Indore finished third of 23 IITs at IIT Patna with seven medals, four of them in AI/ML problem statements.",
    photo: "/photos/techmeet-14-closing.jpg", photoAlt: "The IIT Indore contingent lifts the overall trophy at the Tech Meet 14.0 closing ceremony.",
    title: "Inter IIT Tech Meet 14.0", event: "Inter IIT Tech Meet 14.0", host: "IIT Patna",
    heldOn: "2025-12-28", dateLabel: "December 2025", medal: "bronze", partner: "Inter IIT Tech Meet",
    problem: "", result: "4 in AI/ML: gold in Ebullient, silver in Adobe and Jilo Health, bronze in ISRO. 3 in other problem statements: 1 gold and 2 bronze.", sourceUrl: "https://placement.iiti.ac.in/aboutus/achievements",
  },
  {
    slug: "meet-15", position: 1, shelf: "meet", label: "Tech Meet 15.0", placing: "Third overall",
    summary: "Third of 23 IITs for the second year running. Two of its five medals came from AI/ML problem statements: gold in xTerra and silver in Rime.",
    photo: "/photos/hall/meet-15.webp", photoAlt: "Drawing of the overall podium at Tech Meet 15.0: Kanpur first, Roorkee second, Indore third.",
    title: "Inter IIT Tech Meet 15.0", event: "Inter IIT Tech Meet 15.0", host: "IIT Guwahati",
    heldOn: "2026-12-28", dateLabel: "December 2026", medal: "bronze", partner: "Inter IIT Tech Meet",
    problem: "", result: "2 in AI/ML: gold in xTerra and silver in Rime. 3 in other problem statements: 2 gold and 1 bronze.", sourceUrl: "https://mediawala.in/inter-iit-tech-meet-15-0-iit-indore/",
  },
];

export const PROJECTS: (typeof projects.$inferInsert)[] = [
  {
    slug: "syncro-5", title: "Voice and gesture control for a cobot", kind: "industry", year: 2026, context: "With Addverb", featured: true, position: 1,
    summary: "An Addverb Syncro 5 arm that takes a spoken request, finds the object with a depth camera and hands it over. An operator can switch to a sensor glove and move the arm directly.",
    outcome: "Validated on the physical robot and in simulation. Addverb published the team's write-up.",
    topics: ["Robotics", "Vision", "Speech"],
    links: [{ label: "Read the article", href: "https://addverb.ai/blog/voice-and-gesture-control-on-a-cobot-iit-indore-addverb-syncro-5" }, { label: "Code", href: "https://github.com/CoderSATTY/Cobot-processing" }],
  },
  {
    slug: "ssd-1b", title: "SSD-1B", kind: "industry", year: 2023, context: "Members at Segmind", featured: true, position: 2,
    summary: "A distilled version of Stable Diffusion XL, developed at Segmind by club members Yatharth Gupta and Vishnu Jaddipal.",
    outcome: "Half the size of SDXL and up to 60% faster, with open weights on Hugging Face.",
    topics: ["Diffusion", "Distillation"],
    links: [{ label: "Model card", href: "https://huggingface.co/segmind/SSD-1B" }],
  },
  {
    slug: "attira", title: "Attira AI", kind: "industry", year: 2025, context: "Deployed product", featured: true, position: 3,
    summary: "A virtual fitting room that works from a single photograph. The club's largest team project, taken from research code to a running service.",
    outcome: "GPU memory cut from 40 GB to 13 GB, and cold starts from 50 seconds to 9.",
    topics: ["Diffusion", "Inference"],
    links: [{ label: "Visit Attira", href: "https://attira-nu.vercel.app" }, { label: "Code", href: "https://github.com/YashBhamare123/TryOnPort" }],
  },
  {
    slug: "josh-ai", title: "JoSH AI", kind: "industry", year: 2025, context: "Public tool", featured: true, position: 4,
    summary: "A counselling assistant for JEE applicants. It answers questions on cutoffs, seats, branches and placements from data the team collected by hand.",
    outcome: "Live for students comparing IITs and NITs during JoSAA counselling.",
    topics: ["Retrieval", "Agents"],
    links: [{ label: "Visit JoSH AI", href: "https://josh-ai-gilt.vercel.app" }],
  },
  {
    slug: "lumos", title: "Lumos", kind: "competition", year: 2025, context: "Adobe, Inter IIT 14.0", position: 10,
    summary: "An image editor driven by prompts, with style transfer and 3D-aware object insertion.", outcome: "Silver medal.",
    topics: ["Diffusion", "Segmentation"], links: [{ label: "Demo", href: "https://youtu.be/i-tt5Jt7GBY" }, { label: "Code", href: `${org}/Adobe_InterIIT_14` }],
  },
  {
    slug: "geonli", title: "GeoNLI", kind: "competition", year: 2025, context: "ISRO, Inter IIT 14.0", position: 11,
    summary: "Natural-language questions over satellite imagery: captions, answers and object grounding.", outcome: "Bronze medal.",
    topics: ["Vision-language", "Remote sensing"], links: [{ label: "Code", href: `${org}/ISRO_InterIIT_14` }],
  },
  {
    slug: "hedgemind", title: "HedgeMind", kind: "competition", year: 2025, context: "Pathway, Inter IIT 14.0", position: 12,
    summary: "A trading platform that joins streaming market data, forecasting models and agents that manage a portfolio.",
    topics: ["Agents", "Streaming"], links: [{ label: "Code", href: `${org}/Pathway_InterIIT_14` }],
  },
  {
    slug: "ai-image-detection", title: "Detecting AI-generated images", kind: "competition", year: 2024, context: "Adobe, Inter IIT 13.0", position: 13,
    summary: "Separates real images from generated ones and explains the artefacts that give them away.",
    topics: ["Vision", "Interpretability"], links: [{ label: "Code", href: `${org}/Inter-IIT-13-Adobe` }],
  },
  {
    slug: "agent-007", title: "AI Agent 007", kind: "competition", year: 2023, context: "DevRev, Inter IIT 12.0", position: 14,
    summary: "A language model that plans tool calls against a set of tools that can change at any time.", outcome: "Silver medal.",
    topics: ["Agents", "Language"], links: [{ label: "Code", href: `${org}/DevRev_InterIIT_2024` }],
  },
  {
    slug: "vital-extraction", title: "Vital extraction", kind: "competition", year: 2023, context: "Cloudphysician, Inter IIT 11.0", position: 15,
    summary: "Reads patient vitals from photographs of ICU monitors.", outcome: "Gold medal.",
    topics: ["Vision", "Healthcare"], links: [{ label: "Code", href: `${org}/Cloudphysician-InterIIT2023` }],
  },
  {
    slug: "edigen", title: "Edigen AI", kind: "club", year: 2025, context: "IITI Summer of Code", position: 20,
    summary: "A conversational image editor: describe a change, look at the result, then refine it with a follow-up.", outcome: "Bronze in IITISoC 2025.",
    topics: ["Diffusion", "Language"], links: [{ label: "Code", href: "https://github.com/ThunderBolt4931/Edigen-AI" }],
  },
  {
    slug: "iiti-gpt", title: "IITI-GPT", kind: "club", year: 2023, context: "With the Robotics Club", position: 21,
    summary: "A talking campus guide for new students, running on a Raspberry Pi.",
    topics: ["Retrieval", "Speech"], links: [{ label: "Code", href: `${org}/IITI-GPT` }],
  },
  {
    slug: "anywhere-piano", title: "Anywhere Piano", kind: "club", year: 2024, context: "Club project", position: 22,
    summary: "A piano you play in the air. A camera tracks your fingers and maps them to keys.",
    topics: ["Vision"], links: [{ label: "Code", href: `${org}/AnywherePiano` }],
  },
  {
    slug: "emg-gestures", title: "EMG gesture detection", kind: "club", year: 2024, context: "Club project", position: 23,
    summary: "Recognises hand gestures from muscle signals recorded by an armband.",
    topics: ["Signals"], links: [{ label: "Code", href: `${org}/EMG-Gesture-Detection` }],
  },
  {
    slug: "newsflash", title: "NewsFlash", kind: "club", year: 2024, context: "Club project", position: 24,
    summary: "Summarises the news and translates it into local languages, with attention to factual accuracy.",
    topics: ["Language"], links: [{ label: "Code", href: `${org}/NewsFlash` }],
  },
  {
    slug: "lux-ai", title: "Lux AI agents", kind: "club", year: 2024, context: "Club project", position: 25,
    summary: "Reinforcement learning methods compared on the Lux AI strategy game.",
    topics: ["Reinforcement learning"], links: [{ label: "Code", href: `${org}/LuxAI-RL` }],
  },
];

export const EVENTS: (typeof events.$inferInsert)[] = [
  { slug: "ml-talks-2023", title: "ML Talks, Neural Nexus 2023", heldOn: "2023-04-10", venue: "Online", people: ["Dhruv Sud, Cloudphysician", "Chirag Jain"],
    summary: "Two talks on machine learning in healthcare and on turning AI into a business. More than 50 people joined, over half from other institutes." },
  { slug: "make-your-own-chatgpt", title: "Make Your Own ChatGPT", heldOn: "2023-04-09", venue: "Maitreyi Hall", people: [],
    summary: "An intermediate workshop on instruction-tuned language models, including Alpaca-LoRA, for more than 50 students." },
  { slug: "applications-of-ml", title: "Applications of ML", heldOn: "2023-04-09", venue: "Maitreyi Hall", people: [],
    summary: "An introduction to the field for first-timers: what the algorithms do and where they are used, taught through live demos." },
  { slug: "senior-interaction-2023", title: "Senior interaction", heldOn: "2023-04-06", venue: "LHC L-04", people: ["Aryan Rastogi", "Hasan Mustafa"],
    summary: "Graduating members spoke to first-years about image generation, reinforcement learning and finding a direction in AI." },
  { slug: "gans-workshop", title: "GANs workshop and quiz", heldOn: "2022-09-11", venue: "Sandipani Seminar Hall", people: ["Krish Agrawal", "Khushi Sawla", "PV Shekhar", "Sairaj Loke"],
    summary: "Generative adversarial networks from first principles, followed by a quiz." },
];

export const POSTS: (typeof posts.$inferInsert)[] = [
  {
    slug: "voice-and-gesture-control-on-a-cobot", title: "Voice and gesture control on a cobot", publisher: "Addverb",
    externalUrl: "https://addverb.ai/blog/voice-and-gesture-control-on-a-cobot-iit-indore-addverb-syncro-5",
    excerpt: "How a team at IIT Indore gave the Syncro 5 arm two ways to take instructions, and kept both safe on the same robot.",
    authors: ["Varad Pendse", "Yash Bhamare", "Satyam Ashtikar", "Hrishabh Mittal", "Keshav N.", "Dhananjay Dhumal", "Sinam J.", "Atharva Chavan"],
    status: "published", publishedAt: new Date("2026-04-28T00:00:00Z"),
  },
];

const yt = "https://youtu.be/";
export const ROADMAPS: (typeof roadmaps.$inferInsert)[] = [
  {
    slug: "ai-ml", title: "AI and machine learning",
    summary: "Five levels from your first Python program to training a network in PyTorch, then a choice of three specialisations. If you already know a level, try its exercise and move on.",
    steps: [
      { title: "Python basics", covers: "Variables, conditions, lists, loops, functions",
        summary: "Enough Python to write short programs in a notebook.",
        build: "Split a shared bill: a function that works out how much each person owes or should receive.",
        resources: [{ label: "Learn Python for Beginners", href: `${yt}VKMMqojw9OY` }, { label: "Kaggle Python", href: "https://www.kaggle.com/learn/python" }, { label: "CS50 Python", href: "https://cs50.harvard.edu/python/" }] },
      { title: "Exploratory data analysis", covers: "NumPy, pandas, Matplotlib, Seaborn",
        summary: "Loading, cleaning, summarising and plotting data before modelling it.",
        build: "Compare bike rentals on working days and holidays, then plot them over time and describe the pattern.",
        resources: [{ label: "Kaggle Pandas", href: "https://www.kaggle.com/learn/pandas" }, { label: "Python Data Science Handbook", href: "https://jakevdp.github.io/PythonDataScienceHandbook/" }, { label: "10 Minutes to pandas", href: "https://pandas.pydata.org/docs/user_guide/10min.html" }] },
      { title: "Classical machine learning", covers: "Features, targets, decision trees, evaluation",
        summary: "Train a first model and, just as important, evaluate it fairly.",
        build: "Predict tomorrow's rentals using only what is known tonight, and compare it with always guessing the median.",
        resources: [{ label: "Machine Learning for Everybody", href: `${yt}i_LwzRVP7bg?t=525` }, { label: "Kaggle Intro to ML", href: "https://www.kaggle.com/learn/intro-to-machine-learning" }, { label: "Introduction to Statistical Learning", href: "https://www.statlearning.com/" }] },
      { title: "Neural networks", covers: "Layers, weights, loss, gradient descent",
        summary: "What a network computes, and how it learns from its mistakes.",
        build: "Train a small network in TensorFlow Playground and explain each change you see.",
        resources: [{ label: "3Blue1Brown, chapter 1", href: `${yt}aircAruvnKk` }, { label: "TensorFlow Playground", href: "https://playground.tensorflow.org/" }, { label: "Neural Networks: Zero to Hero", href: "https://karpathy.ai/zero-to-hero.html" }] },
      { title: "Deep learning with PyTorch", covers: "Tensors, the training loop, saving a model",
        summary: "Move from ideas to practice by training an image classifier.",
        build: "Classify clothing with FashionMNIST, find a pair of classes the model confuses, and test one fix.",
        resources: [{ label: "PyTorch: Learn the Basics", href: "https://docs.pytorch.org/tutorials/beginner/basics/intro.html" }, { label: "Learn PyTorch for Deep Learning", href: "https://www.learnpytorch.io/" }, { label: "Dive into Deep Learning", href: "https://d2l.ai/" }] },
    ],
    branches: [
      { title: "Computer vision", covers: "Convolutions, transfer learning", summary: "Retrain an image classifier on photos of two kinds of objects on campus.",
        resources: [{ label: "CNN Explainer", href: "https://poloclub.github.io/cnn-explainer/" }, { label: "PyTorch transfer learning", href: "https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial.html" }, { label: "Stanford CS231n", href: "https://cs231n.stanford.edu/" }] },
      { title: "Language models", covers: "Transformers, pipelines", summary: "Compare how a sentiment classifier handles English and Hinglish reviews.",
        resources: [{ label: "Transformer Explainer", href: "https://poloclub.github.io/transformer-explainer/" }, { label: "Hugging Face LLM Course", href: "https://huggingface.co/learn/llm-course" }, { label: "Stanford CS224N", href: "https://web.stanford.edu/class/cs224n/" }] },
      { title: "Reinforcement learning", covers: "Agents, rewards, policies", summary: "Train an agent on FrozenLake and compare it with a random one over 100 games.",
        resources: [{ label: "Hugging Face Deep RL Course", href: "https://huggingface.co/learn/deep-rl-course/en/unit0/introduction" }, { label: "Sutton and Barto", href: "http://incompleteideas.net/book/the-book-2nd.html" }, { label: "Spinning Up in Deep RL", href: "https://spinningup.openai.com/" }] },
    ],
  },
];

export const INDUCTIONS: (typeof inductions.$inferInsert)[] = [
  {
    slug: "december-2024", title: "December 2024", heldOn: "2024-12-31",
    summary: "Open to first- and second-year students. First-years completed one task, with the second as a bonus. Second-years completed both.",
    tasks: [
      { title: "Real or generated?", detail: "Classify AI-generated images against real ones, starting from a baseline we provided." },
      { title: "Train your own GAN", detail: "Choose a dataset, train a generative adversarial network on it and show what it makes." },
    ],
    links: [{ label: "See the full tasks", href: `${org}/InductionDec2024` }],
  },
];

/** Names and photos are still to come from the club, so these places are left open. */
export const MEMBERS: (typeof members.$inferInsert)[] = [
  { slug: "head", role: "Head", name: "Yash Bhamare", linkedin: "https://www.linkedin.com/in/yashbhamare123", github: "https://github.com/YashBhamare123", position: 1 },
  { slug: "co-head", role: "Co-Head", name: "Satyam Ashtikar", linkedin: "https://www.linkedin.com/in/satyam-ashtikar", github: "https://github.com/CoderSATTY", position: 2 },
  { slug: "projects-head", role: "Projects Head", name: "Ayush Singh Rana", linkedin: "https://www.linkedin.com/in/ayush-singh-rana42", github: "https://github.com/ASR-CuriousOne", position: 3 },
  { slug: "events-head", role: "Events Head", name: "Rudra Chitkara", linkedin: "https://www.linkedin.com/in/rudra-chitkara", position: 4 },
  { slug: "content-head", role: "Content Head", name: "Charmee Thakkar", position: 5 },
  // Open places until the member list arrives: fill in name, photo, linkedin and github.
  ...Array.from({ length: 8 }, (_, i) => ({ slug: `member-${i + 1}`, role: "Member", team: "member" as const, position: 10 + i })),
];
