/*
  You will ask, I will tell. Edit the Q&A here.
  q: the chip label. keys: words that trigger the answer (accents and case ignored).
  a: the answer. chip:false = answered only when typed, no chip.
*/
window.ABOUT = {
  fallback: "That one isn't in my notes yet, so ask me directly: my contact is just below. The short answer is still the same: I am the solution for your problem.",
  items: [
    { q: "Where are you from?", keys: ["from", "where", "live", "lives", "born", "country", "city", "origin", "brazil", "rio", "joao", "pessoa", "location", "based"],
      a: "I'm from Rio de Janeiro. Today I live in João Pessoa, in Paraíba." },
    { q: "How did you start?", keys: ["start", "started", "began", "begin", "first", "coding", "code", "programming", "career", "age", "young", "bvp", "bessemer", "engineer", "history", "company", "job", "works", "work"],
      a: "I wrote my first code at 8 and got my first engineering job at 15. Now I'm 25 and work at BVP (Bessemer Venture Partners), as the first engineer the firm ever hired and the first Brazilian engineer in its history." },
    { q: "What do you do?", keys: ["do", "build", "make", "project", "projects", "role", "data", "engineer", "generalist", "frontend", "backend", "fullstack", "stack", "skills", "3d", "rendering", "software", "profession"],
      a: "Data engineering is my day job. I've also worked on frontend, backend, full stack and 3D rendering, a little bit of everything. I'm a generalist." },
    { q: "Why self-host?", keys: ["self", "host", "hosting", "selfhost", "selfhosting", "own", "ownership", "cloud", "privacy", "homelab", "server", "subscription", "subscriptions", "data"],
      a: "Because it lets me opt out. No subscription hell, and no company deciding what happens to my data. What runs at home is mine." },
    { q: "Who is Alexer Keyan?", keys: ["alexer", "keyan", "alias", "aliases", "nickname", "handle", "pseudonym", "fantasy", "write", "writing", "xandai", "xand"],
      a: "My alias. It's the name I use when I write fantasy and make games." },
    { q: "What are you learning now?", keys: ["learning", "learn", "study", "studying", "now", "currently", "next", "warehouse", "scaling", "painting", "oil"],
      a: "Two things, far apart: scaling data warehouses, and oil painting." },
    { q: "What do you do outside the computer?", keys: ["outside", "fun", "hobby", "hobbies", "free", "time", "paint", "cards", "collect", "bjj", "jiu", "jitsu", "sport", "train", "training", "offline"],
      a: "I paint, collect cards and train BJJ." },
    { q: "One thing to know about you?", keys: ["one", "thing", "know", "about", "yourself", "why", "hire", "hiring", "contact", "email", "reach", "freelance", "available", "need", "problem", "solution"],
      a: "I am the solution for your problem." }
  ]
};
