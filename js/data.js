/* All quiz questions, scenarios, levels and badges. Edit text here without touching the logic. */
const MODULES = {
  m1: { name: "AI Foundations", page: "foundations.html", game: "Teach the Machine" },
  m2: { name: "Tools & Prompting", page: "tools.html", game: "Prompt Builder" },
  m3: { name: "Ethics & Integrity", page: "ethics.html", game: "Choose Wisely" }
};
const XP = { lesson: 20, game: 40, quiz: 100, perfect: 25, course: 60 };
const LEVELS = [
  { at: 0, name: "Rookie" }, { at: 100, name: "Explorer" }, { at: 250, name: "Builder" },
  { at: 450, name: "Strategist" }, { at: 650, name: "AI Navigator" }
];
const BADGES = [
  { id: "first", icon: "👣", name: "First Step", how: "Finish any lesson check" },
  { id: "g1", icon: "🧠", name: "Pattern Spotter", how: "Beat Teach the Machine" },
  { id: "g2", icon: "🛠️", name: "Prompt Architect", how: "Beat Prompt Builder" },
  { id: "g3", icon: "🛡️", name: "Ethics Guardian", how: "Beat Choose Wisely" },
  { id: "q1", icon: "🤖", name: "AI Foundations", how: "Pass the Module 1 quiz" },
  { id: "q2", icon: "🚀", name: "Tool Pilot", how: "Pass the Module 2 quiz" },
  { id: "q3", icon: "⚖️", name: "Fair Player", how: "Pass the Module 3 quiz" },
  { id: "perfect", icon: "💯", name: "Perfect Score", how: "Get 5 of 5 on any quiz" },
  { id: "all", icon: "🏆", name: "AI Navigator", how: "Complete all three modules" }
];
/* Quick checks: a = index of the correct choice */
const CHECKS = {
  "m1-1": { q: "Which one is learning from data instead of following only hand-written rules?", c: ["A calculator adding two numbers", "A spam filter trained on many labeled emails", "A timer that rings after 10 minutes"], a: 1, why: "The filter found patterns in examples. The other two follow fixed instructions." },
  "m1-2": { q: "Sorting unlabeled songs into groups that sound alike is an example of…", c: ["Supervised learning", "Unsupervised learning", "Reinforcement learning"], a: 1, why: "No correct labels are given, so the model finds groups on its own." },
  "m1-3": { q: "A chatbot gives you a book title that sounds real. What should you do?", c: ["Trust it, because it sounded confident", "Check that the book exists in a library catalog or other reliable source", "Ask the same chatbot if it is sure and stop there"], a: 1, why: "Fluent text can still be false. Check outside the chatbot." },
  "m2-1": { q: "You want answers based only on your own class notes. Which kind of tool fits best?", c: ["A source-grounded notebook tool", "An image generator", "A music recommender"], a: 0, why: "Source-grounded tools answer from the files you give them. You should still check them." },
  "m2-2": { q: "Which prompt is strongest?", c: ["photosynthesis", "Tell me about plants.", "I'm a 10th grader. Explain photosynthesis in 5 bullet points, then quiz me with 3 questions."], a: 2, why: "It gives context, a clear task and a format." },
  "m2-3": { q: "Which habit helps you learn the most?", c: ["Copy the answer straight into your homework", "Try first, then ask AI to point out gaps in your thinking", "Ask AI to write it and change a few words"], a: 1, why: "You learn by doing the thinking. AI feedback comes after your attempt." },
  "m3-1": { q: "Why can an AI system be less accurate for some groups of people?", c: ["Computers have opinions", "Its training or test data may not represent everyone well", "It only happens when the internet is slow"], a: 1, why: "Unbalanced data can hide poor performance for under-represented groups." },
  "m3-2": { q: "Which is safest to paste into a public chatbot?", c: ["A friend's medical story with their name", "Your home address and student ID", "A made-up practice paragraph with no personal details"], a: 2, why: "Never share private details about yourself or others." },
  "m3-3": { q: "Your teacher has not said whether AI is allowed on an essay. What is the best move?", c: ["Assume it is allowed", "Ask before using it", "Use it and do not mention it"], a: 1, why: "Class rules differ. Ask first, then disclose what you used." }
};
const QUIZZES = {
  m1: [
    { q: "What is a 'model' in machine learning?", c: ["Software trained on data to make predictions or create content", "A robot with a human shape", "A list of every possible answer"], a: 0, why: "A model is the trained program that produces predictions or content." },
    { q: "Supervised learning uses…", c: ["Data with correct answers (labels)", "No data at all", "Only rewards and penalties"], a: 0, why: "Labels show the model the right answer during training." },
    { q: "Predicting tomorrow's temperature as a number is called…", c: ["Classification", "Regression", "Clustering"], a: 1, why: "Regression predicts a number. Classification picks a category." },
    { q: "A large language model writes replies mainly by…", c: ["Looking up a verified answer for every question", "Predicting likely next pieces of text from patterns", "Asking a human expert"], a: 1, why: "This is why it can sound right and still be wrong." },
    { q: "A confident but false AI answer is often called a…", c: ["Hallucination", "Algorithm", "Dataset"], a: 0, why: "Always verify facts, quotes and citations." }
  ],
  m2: [
    { q: "Which part of a prompt says what the output should look like?", c: ["Role", "Format", "Context"], a: 1, why: "Format covers length, bullets, tables and so on." },
    { q: "The first answer is too hard to understand. Best next step?", c: ["Give up", "Follow up and ask for simpler words and an example", "Copy it anyway"], a: 1, why: "Prompting is iterative: refine and try again." },
    { q: "Which prompt turns AI into a tutor rather than an answer machine?", c: ["Solve #4 and give only the answer.", "Don't solve it. Ask me one question at a time and check my steps.", "Do my worksheet."], a: 1, why: "You still do the thinking." },
    { q: "Before creating an AI tool account you should…", c: ["Check the age rules and your school's policy", "Use a friend's account", "Enter a fake birth date"], a: 0, why: "Terms differ by tool, and many require parent permission under 18." },
    { q: "An AI gives you a statistic for a report. You should…", c: ["Use it with no check", "Find the original source and confirm it", "Round it so errors do not matter"], a: 1, why: "Cite the original source you checked." }
  ],
  m3: [
    { q: "The Gender Shades study found that some commercial systems…", c: ["Were equally accurate for everyone", "Made far more errors on darker-skinned women than on lighter-skinned men", "Could not process any photos"], a: 1, why: "Testing groups separately revealed large gaps." },
    { q: "Which is academic dishonesty in most classes?", c: ["Submitting AI-written work as your own", "Asking your teacher about AI rules", "Using AI to quiz yourself when allowed"], a: 0, why: "Presenting work you did not do as yours is dishonest." },
    { q: "When AI help is allowed, good practice is to…", c: ["Disclose and cite it the way your teacher asks", "Hide it", "Claim a textbook said it"], a: 0, why: "Transparency protects your credibility." },
    { q: "Who is responsible for mistakes in work you turn in?", c: ["The AI company", "You", "Nobody"], a: 1, why: "Your name is on it, so you verify it." },
    { q: "A video shows a public figure saying something shocking. First step?", c: ["Share it fast", "Check trusted news sources and where the clip came from", "Believe it because it is video"], a: 1, why: "AI can create realistic fake audio and video." }
  ]
};
const SCENARIOS = [
  { s: "It is 11 p.m. and your history essay is due tomorrow. A classmate says, 'Just have AI write it.'", c: ["Have AI write it, then swap some words", "Ask your teacher for help or more time, and write your own draft", "Submit last year's essay from a friend"], a: 1, why: "An honest request for help is better than handing in work that is not yours." },
  { s: "Your group wants to upload a survey with classmates' names and answers so AI can summarize it.", c: ["Upload it as it is", "Remove names and identifying details first, and check that school rules allow it", "Upload it from a personal account so the school will not know"], a: 1, why: "Protect other people's privacy before using any online tool." },
  { s: "An AI gives you a perfect quote from a scientist, but you cannot find it anywhere else.", c: ["Use it because it fits", "Leave it out and use a quote you can verify", "Change the name to another scientist"], a: 1, why: "A quote you cannot verify may be invented." },
  { s: "You made a funny AI image of a classmate without asking.", c: ["Post it, it is only a joke", "Do not share it; delete it and respect their consent", "Send it to a small group chat only"], a: 1, why: "Fake images of real people can seriously hurt them, even in a small group." }
];

