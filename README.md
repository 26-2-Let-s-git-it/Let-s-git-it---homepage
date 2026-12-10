<h1>Scholar Map Project</h1>

<p>
  We solve the information gap that prevents eligible students from applying for scholarships simply because they are unaware of them, ensuring that no student loses out on essential financial support opportunities.
</p>

<h2>Main Feature</h2>

<ul>
  <li>Scholar Search</li>
  <li>Scholar Information</li>
  <li>Scholar Calendar</li>
  <li>Scholar Review</li>
</ul>

<h2>Tech Stack</h2>
<h3>BE</h3>
<ul>
  <li>Java 21</li>
  <li>Spring Boot 4.2.0 (Spring Web MVC)</li>
  <li>Spring Data JPA (Hibernate 7)</li>
  <li>Spring Security + JWT (jjwt)</li>
  <li>BCrypt</li>
  <li>Bean Validation (Hibernate Validator)</li>
  <li>MySQL 8.4</li>
  <li>Gradle</li>
  <li>Lombok</li>
</ul>
<h3>FE</h3>
<ul>
  <li>HTML5, CSS3, JavaScript (Vanilla, ES Modules)</li>
  <li>Vite 8</li>
  <li>ESLint, Prettier</li>
</ul>
<h3>Open Api</h3>
<ul>
  <li>Public Data Portal (data.go.kr) Student Financial Aid Information</li>
</ul>

<h2>How to Run</h2>
<h3>1. Backend</h3>
<ul>
  <li>Make sure Java 21 and MySQL 8.4 are installed.</li>
  <li>Configure the database connection and environment variables.</li>
  <li>Run the following command in the backend directory:</li>
</ul>

<pre><code>./gradlew bootRun</code></pre>

<h3>2. Frontend</h3>
<ul>
  <li>Move to the frontend directory.</li>
  <li>Install the required dependencies:</li>
</ul>

<pre><code>npm install</code></pre>

<ul>
  <li>Start the development server:</li>
</ul>

<pre><code>npm run dev</code></pre>

<h3>3. Website</h3>
<a href="https://scholarmap-letsgitit.netlify.app" target="_blank">
  Go to Scholar Map
</a>

<h2>Main Pages</h2>

<h3>1. Main &  Scholar Search Page</h3>
<img src="./screenshots/main.png" alt="Scholar Map Main Page" width="500">

<h3>2. Scholar Calendar</h3>
<img src="./screenshots/calendar.png" alt="Scholar Calendar Page" width="500">

<h3>3. Scholar Review</h3>
<img src="./screenshots/review.png" alt="Scholar Review Page" width="500">

<h2>How to Contribute</h2>
<ol>
  <li>Create a new branch from <code>main</code> for your work.</li>
  <li>Use clear and descriptive commit messages.</li>
  <li>Open a Pull Request to merge your changes into <code>main</code>.</li>
  <li>Review and test your changes before merging.</li>
  <li>Keep the code consistent with the existing project structure and coding style.</li>
</ol>

<p>
  Found a bug or have a suggestion?
  Please open an issue with a description of the problem and steps to reproduce it.
</p>

<h2>License</h2>
<p>
  This project is licensed under the MIT License.
  See the <a href="./LICENSE">LICENSE</a> file for details.
</p>
