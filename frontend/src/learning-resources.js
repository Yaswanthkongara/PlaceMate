const learningResources = {
  HTML: {
    title: "Structuring Content With HTML",
    url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content",
  },
  CSS: {
    title: "CSS Styling Basics",
    url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics",
  },
  JavaScript: {
    title: "Dynamic Scripting With JavaScript",
    url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting",
  },
  Git: {
    title: "Git Basics",
    url: "https://git-scm.com/book/en/v2/Git-Basics-Getting-a-Git-Repository",
  },
  React: {
    title: "React Quick Start",
    url: "https://react.dev/learn",
  },
  TypeScript: {
    title: "TypeScript for the New Programmer",
    url: "https://www.typescriptlang.org/docs/handbook/typescript-from-scratch.html",
  },
  Python: {
    title: "The Python Tutorial",
    url: "https://docs.python.org/3/tutorial/",
  },
  SQL: {
    title: "The SQL Language",
    url: "https://www.postgresql.org/docs/current/tutorial-sql.html",
  },
  Excel: {
    title: "Excel Help & Learning",
    url: "https://support.microsoft.com/en-us/excel/",
  },
  pandas: {
    title: "pandas Getting Started Tutorials",
    url: "https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html",
  },
  "Power BI": {
    title: "Get Started Building With Power BI",
    url: "https://learn.microsoft.com/en-us/training/modules/get-started-with-power-bi/",
  },
  "Node.js": {
    title: "Introduction to Node.js",
    url: "https://nodejs.org/learn/getting-started/introduction-to-nodejs",
  },
  Express: {
    title: "Express Hello World Example",
    url: "https://expressjs.com/en/starter/hello-world/",
  },
  PostgreSQL: {
    title: "PostgreSQL Tutorial",
    url: "https://www.postgresql.org/docs/current/tutorial.html",
  },
  Figma: {
    title: "Figma Design for Beginners",
    url: "https://help.figma.com/hc/en-us/articles/30848209492887-Course-overview-Figma-Design-for-beginners-2025",
  },
  Prototyping: {
    title: "Guide to Prototyping in Figma",
    url: "https://help.figma.com/hc/en-us/articles/360040314193-Guide-to-prototyping-in-Figma",
  },
  Accessibility: {
    title: "Introduction to Web Accessibility",
    url: "https://www.w3.org/WAI/fundamentals/accessibility-intro/",
  },
  Playwright: {
    title: "Getting Started With Playwright",
    url: "https://playwright.dev/docs/intro",
  },
  HTTP: {
    title: "Overview of HTTP",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview",
  },
  Azure: {
    title: "Introduction to Cloud Infrastructure",
    url: "https://learn.microsoft.com/en-us/training/paths/microsoft-azure-fundamentals-describe-cloud-concepts/",
  },
  Docker: {
    title: "Docker Learn",
    url: "https://docs.docker.com/learn/",
  },
  Wireframing: {
    title: "Wireframing Guide",
    url: "https://www.figma.com/resource-library/what-is-wireframing/",
  },
  "Manual Testing": {
    title: "ISTQB Fundamentals of Testing",
    url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf#page=14",
  },
  Selenium: {
    title: "Getting Started With Selenium WebDriver",
    url: "https://www.selenium.dev/documentation/webdriver/getting_started/",
  },
  Java: {
    title: "Getting Started With Java",
    url: "https://dev.java/learn/getting-started/",
  },
  "Spring Boot": {
    title: "Building an Application With Spring Boot",
    url: "https://spring.io/guides/gs/spring-boot/",
  },
  MySQL: {
    title: "MySQL Tutorial",
    url: "https://dev.mysql.com/doc/refman/9.7/en/tutorial.html",
  },
  "REST APIs": {
    title: "Building a RESTful Web Service",
    url: "https://spring.io/guides/gs/rest-service/",
  },
  "Data Structures": {
    title: "Lists, Stacks, and Queues",
    url: "https://opendsa-server.cs.vt.edu/ODSA/Books/CS3/html/ListIntro.html",
  },
  OOP: {
    title: "Object-Oriented Programming Concepts",
    url: "https://dev.java/learn/language/oop/classes/",
  },
  Django: {
    title: "Writing Your First Django App",
    url: "https://docs.djangoproject.com/en/6.0/intro/tutorial01/",
  },
  Linux: {
    title: "Introduction to Linux",
    url: "https://training.linuxfoundation.org/training/introduction-to-linux/",
  },
  "GitHub Actions": {
    title: "Quickstart for GitHub Actions",
    url: "https://docs.github.com/en/actions/get-started/quickstart",
  },
  Kubernetes: {
    title: "Learn Kubernetes Basics",
    url: "https://kubernetes.io/docs/tutorials/kubernetes-basics/",
  },
};

const resourcesBySkill = new Map(
  Object.entries(learningResources).map(([skill, resource]) => [skill.toLowerCase(), resource]),
);

export function getLearningResource(skill) {
  const name = skill.trim().replace(/\s+/g, " ");
  const resource = resourcesBySkill.get(name.toLowerCase());
  if (resource) return resource;

  const query = new URLSearchParams({ q: `${name} beginner tutorial` });
  return { title: "Search for a tutorial", url: `https://www.google.com/search?${query}` };
}
