// players.js
// Official TATA IPL 2025 Auction List (set-ordered, normalized for server.js buildRoomPlayers)

const RAW_PLAYERS = [
  // M1
  { id: 1, set: "M1", name: "Rishabh Pant", country: "India", age: 27, nationality: "IND", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 2, set: "M1", name: "Virat Kohli", country: "India", age: 36, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 3, set: "M1", name: "Ravindra Jadeja", country: "India", age: 36, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 4, set: "M1", name: "Kagiso Rabada", country: "South Africa", age: 29, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 5, set: "M1", name: "Shreyas Iyer", country: "India", age: 29, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 6, set: "M1", name: "Sunil Narine", country: "West Indies", age: 36, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 7, set: "M1", name: "Hardik Pandya", country: "India", age: 31, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 8, set: "M1", name: "Heinrich Klaasen", country: "South Africa", age: 33, nationality: "Overseas", role: "WicketKeeper", basePrice: 1.5 },
  { id: 9, set: "M1", name: "Shubman Gill", country: "India", age: 25, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 10, set: "M1", name: "Mitchell Starc", country: "Australia", age: 35, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 11, set: "M1", name: "Rashid Khan", country: "Afghanistan", age: 26, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 12, set: "M1", name: "SuryaKumar yadav", country: "India", age: 34, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 13, set: "M1", name: "Abhishek sharma", country: "India", age: 24, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 14, set: "M1", name: "Rinku Singh", country: "India", age: 27, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 15, set: "M1", name: "Axar Patel", country: "India", age: 30, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 16, set: "M1", name: "David Miller", country: "South Africa", age: 35, nationality: "Overseas", role: "Batter", basePrice: 2.0 },
  { id: 17, set: "M1", name: "Jasprit Bumrah", country: "India", age: 31, nationality: "IND", role: "Bowler", basePrice: 2.0 },

  // M2
  { id: 18, set: "M2", name: "Jos Buttler", country: "England", age: 34, nationality: "Overseas", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 19, set: "M2", name: "Rohit Sharma", country: "India", age: 37, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 20, set: "M2", name: "Travis Head", country: "Australia", age: 30, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 21, set: "M2", name: "Yuzvendra Chahal", country: "India", age: 34, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 22, set: "M2", name: "KL Rahul", country: "India", age: 32, nationality: "IND", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 23, set: "M2", name: "Shivam Dube", country: "India", age: 31, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 24, set: "M2", name: "Arshdeep Singh", country: "India", age: 26, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 25, set: "M2", name: "Sanju Samson", country: "India", age: 30, nationality: "IND", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 26, set: "M2", name: "Mohammad Shami", country: "India", age: 34, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 27, set: "M2", name: "Yashasvi jaiswal", country: "India", age: 22, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 28, set: "M2", name: "Mohammad Siraj", country: "India", age: 31, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 29, set: "M2", name: "Ruturaj Gaikwad", country: "India", age: 27, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 30, set: "M2", name: "Pat Cummins", country: "Australia", age: 31, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 31, set: "M2", name: "Vaibhav Suryavanshi", country: "India", age: 14, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 32, set: "M2", name: "Rajat Patidar", country: "India", age: 31, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 33, set: "M2", name: "Kuldeep Yadav", country: "India", age: 30, nationality: "IND", role: "Bowler", basePrice: 2.0 },

  // BA1
  { id: 34, set: "BA1", name: "Sai Sudharsan", country: "India", age: 23, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 35, set: "BA1", name: "Tilak Varma", country: "India", age: 22, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 36, set: "BA1", name: "Simron hetmyer", country: "West Indies", age: 27, nationality: "Overseas", role: "Batter", basePrice: 2.0 },
  { id: 37, set: "BA1", name: "Harry Brook", country: "England", age: 26, nationality: "Overseas", role: "Batter", basePrice: 2.0 },
  { id: 38, set: "BA1", name: "Devon Conway", country: "New Zealand", age: 33, nationality: "Overseas", role: "Batter", basePrice: 1.5 },
  { id: 39, set: "BA1", name: "Aiden Markram", country: "South Africa", age: 30, nationality: "Overseas", role: "Batter", basePrice: 2.0 },
  { id: 40, set: "BA1", name: "Glenn Phillips", country: "New Zealand", age: 28, nationality: "Overseas", role: "Batter", basePrice: 2.0 },

  // AL1
  { id: 41, set: "AL1", name: "Shardul Thakur", country: "India", age: 33, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 42, set: "AL1", name: "Ben Stokes", country: "England", age: 33, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 43, set: "AL1", name: "Mitchell Marsh", country: "Australia", age: 33, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 44, set: "AL1", name: "Marcus Stoinis", country: "Australia", age: 35, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 45, set: "AL1", name: "Sam Curran", country: "England", age: 26, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 46, set: "AL1", name: "Riyan Parag", country: "India", age: 23, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 47, set: "AL1", name: "Nitish Kumar Reddy", country: "India", age: 21, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 48, set: "AL1", name: "Will Jacks", country: "England", age: 26, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 49, set: "AL1", name: "Venkatesh Iyer", country: "India", age: 30, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 319, set: "AL1", name: "Cameron Green", country: "Australia", age: 25, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },

  // WK1
  { id: 50, set: "WK1", name: "Nicholas Pooran", country: "West Indies", age: 29, nationality: "Overseas", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 51, set: "WK1", name: "Phil Salt", country: "England", age: 28, nationality: "Overseas", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 52, set: "WK1", name: "Quinton de Kock", country: "South Africa", age: 31, nationality: "Overseas", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 53, set: "WK1", name: "Ishan Kishan", country: "India", age: 26, nationality: "IND", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 54, set: "WK1", name: "Tristan Stubbs", country: "South Africa", age: 24, nationality: "Overseas", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 55, set: "WK1", name: "Jitesh Sharma", country: "India", age: 31, nationality: "IND", role: "Wicketkeeper", basePrice: 1.5 },

  // FA1
  { id: 56, set: "FA1", name: "Tushar Deshpande", country: "India", age: 29, nationality: "IND", role: "Bowler", basePrice: 1.5 },
  { id: 57, set: "FA1", name: "Harshit Rana", country: "India", age: 22, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 58, set: "FA1", name: "Trent Boult", country: "New Zealand", age: 35, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 59, set: "FA1", name: "Josh Hazlewood", country: "Australia", age: 33, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 60, set: "FA1", name: "Jofra Archer", country: "England", age: 29, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 61, set: "FA1", name: "Mayank yadav", country: "India", age: 22, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 62, set: "FA1", name: "T. Natarajan", country: "India", age: 33, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 63, set: "FA1", name: "Sandeep Sharma", country: "India", age: 31, nationality: "IND", role: "Bowler", basePrice: 1.0 },
  { id: 64, set: "FA1", name: "Anrich Nortje", country: "South Africa", age: 31, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 65, set: "FA1", name: "Khaleel Ahmed", country: "India", age: 27, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 66, set: "FA1", name: "Prasidh Krishna", country: "India", age: 29, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 67, set: "FA1", name: "Mustafizur Rahman", country: "Bangladesh", age: 29, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },

  // SP1
  { id: 68, set: "SP1", name: "Ravi Bishnoi", country: "India", age: 24, nationality: "IND", role: "Bowler", basePrice: 1.5 },
  { id: 69, set: "SP1", name: "Varun Chakaravarthy", country: "India", age: 33, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 70, set: "SP1", name: "Noor Ahmad", country: "Afghanistan", age: 20, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 71, set: "SP1", name: "Rahul Chahar", country: "India", age: 25, nationality: "IND", role: "Bowler", basePrice: 1.0 },
  { id: 72, set: "SP1", name: "Wanindu Hasaranga", country: "Sri Lanka", age: 27, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 73, set: "SP1", name: "Maheesh Theekshana", country: "Sri Lanka", age: 24, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 74, set: "SP1", name: "Adam Zampa", country: "Australia", age: 32, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },

  // UBA1
  { id: 75, set: "UBA1", name: "Ayush Badoni", country: "India", age: 25, nationality: "IND", role: "Batter", basePrice: 0.4 },
  { id: 76, set: "UBA1", name: "Nehal Wadhera", country: "India", age: 24, nationality: "IND", role: "Batter", basePrice: 0.6 },
  { id: 77, set: "UBA1", name: "Angkrish Raghuvanshi", country: "India", age: 20, nationality: "IND", role: "Batter", basePrice: 0.4 },
  { id: 78, set: "UBA1", name: "Ayush Mhatre", country: "India", age: 17, nationality: "IND", role: "Batter", basePrice: 1.0 },
  { id: 79, set: "UBA1", name: "Aniket Verma", country: "India", age: 23, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 80, set: "UBA1", name: "Shaik Rasheed", country: "India", age: 20, nationality: "IND", role: "Batter", basePrice: 0.2 },
    // UAL1
  { id: 81, set: "UAL1", name: "Shahrukh Khan", country: "India", age: 29, nationality: "IND", role: "All-Rounder", basePrice: 0.4 },
  { id: 82, set: "UAL1", name: "Naman Dhir", country: "India", age: 25, nationality: "IND", role: "All-Rounder", basePrice: 1.0 },
  { id: 83, set: "UAL1", name: "Ashutosh Sharma", country: "India", age: 26, nationality: "IND", role: "All-Rounder", basePrice: 1.5 },
  { id: 84, set: "UAL1", name: "Shashank Singh", country: "India", age: 33, nationality: "IND", role: "All-Rounder", basePrice: 1.5 },
  { id: 85, set: "UAL1", name: "Rahul Tewatia", country: "India", age: 31, nationality: "IND", role: "All-Rounder", basePrice: 0.4 },
  { id: 86, set: "UAL1", name: "Ramandeep Singh", country: "India", age: 27, nationality: "IND", role: "All-Rounder", basePrice: 0.4 },
  { id: 87, set: "UAL1", name: "Sameer Rizvi", country: "India", age: 21, nationality: "IND", role: "All-Rounder", basePrice: 0.4 },
  { id: 88, set: "UAL1", name: "Mahipal Lomror", country: "India", age: 25, nationality: "IND", role: "All-Rounder", basePrice: 0.4 },

  // UWK1
  { id: 89, set: "UWK1", name: "Abishek Porel", country: "India", age: 22, nationality: "IND", role: "Wicketkeeper", basePrice: 1.0 },
  { id: 90, set: "UWK1", name: "Prabhsimran Singh", country: "India", age: 24, nationality: "IND", role: "Wicketkeeper", basePrice: 1.0 },
  { id: 91, set: "UWK1", name: "Urvil Patel", country: "India", age: 26, nationality: "IND", role: "Wicketkeeper", basePrice: 0.4 },
  { id: 92, set: "UWK1", name: "Robin Minz", country: "India", age: 22, nationality: "IND", role: "Wicketkeeper", basePrice: 0.4 },
  { id: 93, set: "UWK1", name: "Kartik Sharma", country: "India", age: 18, nationality: "IND", role: "Wicketkeeper", basePrice: 0.4 },

  // UFA1
  { id: 94, set: "UFA1", name: "Mohsin khan", country: "India", age: 26, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 95, set: "UFA1", name: "Vaibhav Arora", country: "India", age: 27, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 96, set: "UFA1", name: "Rasikh Dar", country: "India", age: 25, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 97, set: "UFA1", name: "Akash Madhwal", country: "India", age: 31, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 98, set: "UFA1", name: "Yash Thakur", country: "India", age: 26, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 99, set: "UFA1", name: "Kartik Tyagi", country: "India", age: 24, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 100, set: "UFA1", name: "Yash Dayal", country: "India", age: 27, nationality: "IND", role: "Bowler", basePrice: 0.6 },

  // USP1
  { id: 101, set: "USP1", name: "Suyash Sharma", country: "India", age: 21, nationality: "IND", role: "Bowler", basePrice: 1.0 },
  { id: 102, set: "USP1", name: "Mayank Markande", country: "India", age: 27, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 103, set: "USP1", name: "Shreyas Gopal", country: "India", age: 31, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 104, set: "USP1", name: "Zeeshan Ansari", country: "India", age: 25, nationality: "IND", role: "Bowler", basePrice: 0.2 },

  // BA2
  { id: 105, set: "BA2", name: "Jake Fraser-McGurk", country: "Australia", age: 22, nationality: "Overseas", role: "Batter", basePrice: 1.5 },
  { id: 106, set: "BA2", name: "Finn Allen", country: "New Zealand", age: 25, nationality: "Overseas", role: "Batter", basePrice: 2.0 },
  { id: 107, set: "BA2", name: "Dewald Brevis", country: "South Africa", age: 21, nationality: "Overseas", role: "Batter", basePrice: 1.5 },
  { id: 108, set: "BA2", name: "Sherfane Rutherford", country: "West Indies", age: 26, nationality: "Overseas", role: "Batter", basePrice: 1.5 },
  { id: 109, set: "BA2", name: "Rovman Powell", country: "West Indies", age: 31, nationality: "Overseas", role: "Batter", basePrice: 1.5 },
  { id: 110, set: "BA2", name: "Devdutt Padikkal", country: "India", age: 24, nationality: "IND", role: "Batter", basePrice: 2.0 },
  { id: 111, set: "BA2", name: "Rilee Rossouw", country: "South Africa", age: 35, nationality: "Overseas", role: "Batter", basePrice: 1.5 },

  // AL2
  { id: 112, set: "AL2", name: "Nitish Rana", country: "India", age: 31, nationality: "IND", role: "All-Rounder", basePrice: 1.5 },
  { id: 113, set: "AL2", name: "Krunal Pandya", country: "India", age: 34, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 114, set: "AL2", name: "Liam Livingstone", country: "England", age: 31, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 115, set: "AL2", name: "Marco Jansen", country: "South Africa", age: 24, nationality: "Overseas", role: "All-Rounder", basePrice: 1.5 },
  { id: 116, set: "AL2", name: "Daryl Mitchell", country: "New Zealand", age: 33, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 117, set: "AL2", name: "Washington Sundar", country: "India", age: 25, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 118, set: "AL2", name: "Tim David", country: "Australia", age: 29, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 119, set: "AL2", name: "Mitchell Santner", country: "New Zealand", age: 33, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 120, set: "AL2", name: "Azmatullah Omarzai", country: "Afghanistan", age: 25, nationality: "Overseas", role: "All-Rounder", basePrice: 1.5 },
  { id: 121, set: "AL2", name: "Jason Holder", country: "West Indies", age: 33, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },

  // WK2
  { id: 122, set: "WK2", name: "Jonny Bairstow", country: "England", age: 35, nationality: "Overseas", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 123, set: "WK2", name: "Rahmanullah Gurbaz", country: "Afghanistan", age: 23, nationality: "Overseas", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 124, set: "WK2", name: "Dhruv Jurel", country: "India", age: 23, nationality: "IND", role: "Wicketkeeper", basePrice: 1.5 },
  { id: 125, set: "WK2", name: "Josh Inglis", country: "Australia", age: 30, nationality: "Overseas", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 126, set: "WK2", name: "Ryan Rickelton", country: "South Africa", age: 28, nationality: "Overseas", role: "Wicketkeeper", basePrice: 1.0 },
  { id: 127, set: "WK2", name: "Donovan Ferreira", country: "South Africa", age: 26, nationality: "Overseas", role: "Wicketkeeper", basePrice: 1.0 },

  // FA2
  { id: 128, set: "FA2", name: "Avesh Khan", country: "India", age: 28, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 129, set: "FA2", name: "Lungi Ngidi", country: "South Africa", age: 29, nationality: "Overseas", role: "Bowler", basePrice: 1.0 },
  { id: 130, set: "FA2", name: "Matheesa Pathirana", country: "Sri Lanka", age: 22, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 131, set: "FA2", name: "Harshal Patel", country: "India", age: 34, nationality: "IND", role: "All-Rounder", basePrice: 2.0 },
  { id: 132, set: "FA2", name: "Bhuvneshwar Kumar", country: "India", age: 35, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 133, set: "FA2", name: "Deepak Chahar", country: "India", age: 32, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 134, set: "FA2", name: "Gerald Coetzee", country: "South Africa", age: 24, nationality: "Overseas", role: "Bowler", basePrice: 1.25 },
  { id: 135, set: "FA2", name: "Lockie Ferguson", country: "New Zealand", age: 33, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 136, set: "FA2", name: "Mukesh Kumar", country: "India", age: 31, nationality: "IND", role: "Bowler", basePrice: 2.0 },
  { id: 137, set: "FA2", name: "Nathan Ellis", country: "Australia", age: 30, nationality: "Overseas", role: "Bowler", basePrice: 1.25 },
  { id: 138, set: "FA2", name: "Nandre Burger", country: "South Africa", age: 29, nationality: "Overseas", role: "Bowler", basePrice: 1.25 },
  { id: 139, set: "FA2", name: "Spencer Johnson", country: "Australia", age: 29, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 140, set: "FA2", name: "Matt Henry", country: "New Zealand", age: 33, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },

  // SP2
  { id: 141, set: "SP2", name: "Allah Ghazanfar", country: "Afghanistan", age: 19, nationality: "Overseas", role: "Bowler", basePrice: 0.4 },
  { id: 142, set: "SP2", name: "Akeal Hosein", country: "West Indies", age: 31, nationality: "Overseas", role: "Bowler", basePrice: 1.25 },
  { id: 143, set: "SP2", name: "Keshav Maharaj", country: "South Africa", age: 34, nationality: "Overseas", role: "Bowler", basePrice: 0.4 },
  { id: 144, set: "SP2", name: "Mujeeb Ur Rahman", country: "Afghanistan", age: 24, nationality: "Overseas", role: "Bowler", basePrice: 1.5 },
  { id: 145, set: "SP2", name: "Adil Rashid", country: "England", age: 37, nationality: "Overseas", role: "Bowler", basePrice: 1.5 },
  { id: 146, set: "SP2", name: "R. Sai Kishore", country: "India", age: 28, nationality: "IND", role: "Bowler", basePrice: 1.0 },

  // UBA2
  { id: 147, set: "UBA2", name: "Atharva Taide", country: "India", age: 24, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 148, set: "UBA2", name: "Abhinav Manohar", country: "India", age: 30, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 149, set: "UBA2", name: "Anmolpreet Singh", country: "India", age: 27, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 150, set: "UBA2", name: "Shubham Dubey", country: "India", age: 30, nationality: "IND", role: "Batter", basePrice: 0.4 },
  { id: 151, set: "UBA2", name: "Priyam Garg", country: "India", age: 24, nationality: "IND", role: "Batter", basePrice: 0.2 },

  // UAL2
  { id: 152, set: "UAL2", name: "Harpreet Brar", country: "India", age: 29, nationality: "IND", role: "All-Rounder", basePrice: 0.4 },
  { id: 153, set: "UAL2", name: "Abdul Samad", country: "India", age: 23, nationality: "IND", role: "All-Rounder", basePrice: 0.4 },
  { id: 154, set: "UAL2", name: "Priyansh Arya", country: "India", age: 23, nationality: "IND", role: "All-Rounder", basePrice: 1.0 },
  { id: 155, set: "UAL2", name: "Vipraj Nigam", country: "India", age: 20, nationality: "IND", role: "All-Rounder", basePrice: 0.4 },
  { id: 156, set: "UAL2", name: "Anshul Kamboj", country: "India", age: 24, nationality: "IND", role: "All-Rounder", basePrice: 1.0 },
  { id: 157, set: "UAL2", name: "Anukul Roy", country: "India", age: 26, nationality: "IND", role: "All-Rounder", basePrice: 0.4 },
  { id: 158, set: "UAL2", name: "Swapnil Singh", country: "India", age: 34, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 159, set: "UAL2", name: "Duan Jansen", country: "South Africa", age: 24, nationality: "Overseas", role: "All-Rounder", basePrice: 0.2 },
    // UWK2
  { id: 160, set: "UWK2", name: "Aryan Juyal", country: "India", age: 23, nationality: "IND", role: "Wicketkeeper", basePrice: 0.2 },
  { id: 161, set: "UWK2", name: "Kumar Kushagra", country: "India", age: 20, nationality: "IND", role: "Wicketkeeper", basePrice: 0.2 },
  { id: 162, set: "UWK2", name: "Anuj Rawat", country: "India", age: 25, nationality: "IND", role: "Wicketkeeper", basePrice: 0.2 },
  { id: 163, set: "UWK2", name: "Salil Arora", country: "India", age: 22, nationality: "IND", role: "Wicketkeeper", basePrice: 0.4 },
  { id: 164, set: "UWK2", name: "Tejasvi Dahiya", country: "India", age: 22, nationality: "IND", role: "Wicketkeeper", basePrice: 0.2 },

  // UFA2
  { id: 165, set: "UFA2", name: "Prince Yadav", country: "India", age: 23, nationality: "IND", role: "Bowler", basePrice: 1.0 },
  { id: 166, set: "UFA2", name: "Simarjeet Singh", country: "India", age: 27, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 167, set: "UFA2", name: "Vyshak Vijaykumar", country: "India", age: 28, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 168, set: "UFA2", name: "Gurnoor Singh Brar", country: "India", age: 24, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 169, set: "UFA2", name: "Mukesh Choudhary", country: "India", age: 28, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 170, set: "UFA2", name: "Sakib Hussain", country: "India", age: 20, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 171, set: "UFA2", name: "Ashwani Kumar", country: "India", age: 23, nationality: "IND", role: "Bowler", basePrice: 0.4 },

  // USP2
  { id: 172, set: "USP2", name: "Karn Sharma", country: "India", age: 37, nationality: "IND", role: "Bowler", basePrice: 0.6 },
  { id: 173, set: "USP2", name: "Kumar Kartikeya Singh", country: "India", age: 27, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 174, set: "USP2", name: "Digvesh Singh Rathi", country: "India", age: 25, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 175, set: "USP2", name: "M. Siddharth", country: "India", age: 26, nationality: "IND", role: "Bowler", basePrice: 0.4 },

  // BA3
  { id: 176, set: "BA3", name: "Sarfaraz Khan", country: "India", age: 27, nationality: "IND", role: "All-Rounder", basePrice: 1.0 },
  { id: 177, set: "BA3", name: "Mayank Agarwal", country: "India", age: 33, nationality: "IND", role: "Batter", basePrice: 1.0 },
  { id: 178, set: "BA3", name: "Rahul Tripathi", country: "India", age: 34, nationality: "IND", role: "Batter", basePrice: 0.6 },
  { id: 179, set: "BA3", name: "Ajinkya Rahane", country: "India", age: 36, nationality: "IND", role: "Batter", basePrice: 1.5 },
  { id: 180, set: "BA3", name: "Prithvi Shaw", country: "India", age: 25, nationality: "IND", role: "Batter", basePrice: 0.4 },
  { id: 181, set: "BA3", name: "Manish Pandey", country: "India", age: 35, nationality: "IND", role: "Batter", basePrice: 1.0 },
  { id: 182, set: "BA3", name: "James Vince", country: "England", age: 34, nationality: "Overseas", role: "Batter", basePrice: 1.5 },

  // AL3
  { id: 183, set: "AL3", name: "Corbin Bosch", country: "South Africa", age: 30, nationality: "Overseas", role: "All-Rounder", basePrice: 0.8 },
  { id: 184, set: "AL3", name: "Cooper Connolly", country: "Australia", age: 21, nationality: "Overseas", role: "All-Rounder", basePrice: 0.8 },
  { id: 185, set: "AL3", name: "Shahbaz Ahamad", country: "India", age: 30, nationality: "IND", role: "All-Rounder", basePrice: 1.0 },
  { id: 186, set: "AL3", name: "Rachin Ravindra", country: "New Zealand", age: 25, nationality: "Overseas", role: "All-Rounder", basePrice: 1.5 },
  { id: 187, set: "AL3", name: "Romario Shepherd", country: "West Indies", age: 30, nationality: "Overseas", role: "All-Rounder", basePrice: 1.5 },
  { id: 188, set: "AL3", name: "Jacob Bethell", country: "England", age: 21, nationality: "Overseas", role: "All-Rounder", basePrice: 1.25 },
  { id: 189, set: "AL3", name: "Matthew Short", country: "Australia", age: 29, nationality: "Overseas", role: "All-Rounder", basePrice: 1.0 },
  { id: 190, set: "AL3", name: "Sikandar Raza", country: "Zimbabwe", age: 38, nationality: "Overseas", role: "All-Rounder", basePrice: 1.25 },
  { id: 191, set: "AL3", name: "Jamie Overton", country: "England", age: 30, nationality: "Overseas", role: "All-Rounder", basePrice: 1.25 },
  { id: 192, set: "AL3", name: "Brydon Carse", country: "England", age: 29, nationality: "Overseas", role: "All-Rounder", basePrice: 1.0 },

  // WK3
  { id: 193, set: "WK3", name: "Shai Hope", country: "West Indies", age: 31, nationality: "Overseas", role: "Wicketkeeper", basePrice: 1.25 },
  { id: 194, set: "WK3", name: "Tim Seifert", country: "New Zealand", age: 30, nationality: "Overseas", role: "Wicketkeeper", basePrice: 1.25 },
  { id: 195, set: "WK3", name: "Tom Banton", country: "England", age: 26, nationality: "Overseas", role: "Wicketkeeper", basePrice: 2.0 },
  { id: 196, set: "WK3", name: "Sam Billings", country: "England", age: 33, nationality: "Overseas", role: "Wicketkeeper", basePrice: 1.5 },
  { id: 197, set: "WK3", name: "Kusal Mendis", country: "Sri Lanka", age: 30, nationality: "Overseas", role: "Wicketkeeper", basePrice: 0.8 },

  // FA3
  { id: 198, set: "FA3", name: "Naveen-ul-Haq", country: "Afghanistan", age: 25, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 199, set: "FA3", name: "Fazalhaq Farooqi", country: "Afghanistan", age: 24, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 200, set: "FA3", name: "Ishant Sharma", country: "India", age: 36, nationality: "IND", role: "Bowler", basePrice: 1.0 },
  { id: 201, set: "FA3", name: "Nuwan Thushara", country: "Sri Lanka", age: 30, nationality: "Overseas", role: "Bowler", basePrice: 1.0 },
  { id: 202, set: "FA3", name: "Umran Malik", country: "India", age: 25, nationality: "IND", role: "Bowler", basePrice: 0.8 },
  { id: 203, set: "FA3", name: "Akash Deep", country: "India", age: 28, nationality: "IND", role: "Bowler", basePrice: 1.0 },
  { id: 204, set: "FA3", name: "Alzarri Joseph", country: "West Indies", age: 28, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 205, set: "FA3", name: "Reece Topley", country: "England", age: 31, nationality: "Overseas", role: "Bowler", basePrice: 0.6 },
  { id: 206, set: "FA3", name: "Josh Little", country: "Ireland", age: 25, nationality: "Overseas", role: "Bowler", basePrice: 0.6 },
  { id: 207, set: "FA3", name: "Shamar Joseph", country: "West Indies", age: 25, nationality: "Overseas", role: "Bowler", basePrice: 0.6 },
  { id: 208, set: "FA3", name: "Kyle Jamieson", country: "New Zealand", age: 30, nationality: "Overseas", role: "Bowler", basePrice: 1.5 },

  // SP3
  { id: 209, set: "SP3", name: "Rishad Hossain", country: "Bangladesh", age: 22, nationality: "Overseas", role: "Bowler", basePrice: 0.6 },
  { id: 210, set: "SP3", name: "Tabraiz Shamsi", country: "South Africa", age: 35, nationality: "Overseas", role: "Bowler", basePrice: 1.5 },

  // UBA3
  { id: 211, set: "UBA3", name: "Yash Dhull", country: "India", age: 22, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 212, set: "UBA3", name: "Swastik Chhikara", country: "India", age: 20, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 213, set: "UBA3", name: "Smaran Ravichandran", country: "India", age: 21, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 214, set: "UBA3", name: "Salman Nizar", country: "India", age: 27, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 215, set: "UBA3", name: "Leus du Plooy", country: "England", age: 29, nationality: "Overseas", role: "Batter", basePrice: 0.4 },

  // UAL3
  { id: 216, set: "UAL3", name: "Musheer Khan", country: "India", age: 20, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 217, set: "UAL3", name: "Suryansh Shedge", country: "India", age: 22, nationality: "IND", role: "All-Rounder", basePrice: 0.6 },
  { id: 218, set: "UAL3", name: "Tanush Kotian", country: "India", age: 26, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 219, set: "UAL3", name: "Shams Mulani", country: "India", age: 28, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 220, set: "UAL3", name: "Yudhvir Charak", country: "India", age: 27, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 221, set: "UAL3", name: "Rajvardhan Hangargekar", country: "India", age: 22, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 222, set: "UAL3", name: "Harsh Dubey", country: "India", age: 22, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },

  // UWK3
  { id: 223, set: "UWK3", name: "Vishnu Vinod", country: "India", age: 28, nationality: "IND", role: "Wicketkeeper", basePrice: 0.2 },
  { id: 224, set: "UWK3", name: "Vansh Bedi", country: "India", age: 22, nationality: "IND", role: "Wicketkeeper", basePrice: 0.2 },
  { id: 225, set: "UWK3", name: "Saurav Chauhan", country: "India", age: 24, nationality: "IND", role: "Wicketkeeper", basePrice: 0.2 },
  { id: 226, set: "UWK3", name: "Mohammed Azharuddeen", country: "India", age: 31, nationality: "IND", role: "Wicketkeeper", basePrice: 0.2 },
  { id: 227, set: "UWK3", name: "Baba Indrajith", country: "India", age: 30, nationality: "IND", role: "Wicketkeeper", basePrice: 0.2 },

  // UFA3
  { id: 228, set: "UFA3", name: "Praful Hinge", country: "India", age: 23, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 229, set: "UFA3", name: "Arjun Tendulkar", country: "India", age: 25, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 230, set: "UFA3", name: "Akash Singh", country: "India", age: 22, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 231, set: "UFA3", name: "Gurjapneet Singh", country: "India", age: 26, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 232, set: "UFA3", name: "Aaqib Khan", country: "India", age: 21, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 233, set: "UFA3", name: "Naman Tiwari", country: "India", age: 19, nationality: "IND", role: "Bowler", basePrice: 0.2 },

  // USP3
    { id: 234, set: "USP3", name: "Manav Suthar", country: "India", age: 22, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 235, set: "USP3", name: "Himanshu Sharma", country: "India", age: 26, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 236, set: "USP3", name: "Prashant Solanki", country: "India", age: 25, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 237, set: "USP3", name: "Ballapudi Yeswanth", country: "India", age: 20, nationality: "IND", role: "Bowler", basePrice: 0.2 },

  // BA4
  { id: 238, set: "BA4", name: "Matthew Breetzke", country: "South Africa", age: 26, nationality: "Overseas", role: "Batter", basePrice: 0.6 },
  { id: 239, set: "BA4", name: "Evin Lewis", country: "West Indies", age: 33, nationality: "Overseas", role: "Batter", basePrice: 2.0 },
  { id: 240, set: "BA4", name: "Pathum Nissanka", country: "Sri Lanka", age: 26, nationality: "Overseas", role: "Batter", basePrice: 0.6 },

  // AL4
  { id: 241, set: "AL4", name: "Krishnappa Gowtham", country: "India", age: 36, nationality: "IND", role: "All-Rounder", basePrice: 1.0 },
  { id: 242, set: "AL4", name: "Moeen Ali", country: "England", age: 37, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 243, set: "AL4", name: "Kamindu Mendis", country: "Sri Lanka", age: 26, nationality: "Overseas", role: "All-Rounder", basePrice: 0.8 },
  { id: 244, set: "AL4", name: "Tom Curran", country: "England", age: 30, nationality: "Overseas", role: "All-Rounder", basePrice: 2.0 },
  { id: 245, set: "AL4", name: "Nathan Smith", country: "New Zealand", age: 26, nationality: "Overseas", role: "All-Rounder", basePrice: 1.0 },
  { id: 246, set: "AL4", name: "Wiaan Mulder", country: "South Africa", age: 27, nationality: "Overseas", role: "All-Rounder", basePrice: 0.6 },
  { id: 247, set: "AL4", name: "Dasun Shanaka", country: "Sri Lanka", age: 33, nationality: "Overseas", role: "All-Rounder", basePrice: 0.6 },

  // WK4
  { id: 248, set: "WK4", name: "KS Bharat", country: "India", age: 31, nationality: "IND", role: "Wicketkeeper", basePrice: 0.6 },
  { id: 249, set: "WK4", name: "Jordan Cox", country: "England", age: 24, nationality: "Overseas", role: "Wicketkeeper", basePrice: 1.25 },
  { id: 250, set: "WK4", name: "Litton Das", country: "Bangladesh", age: 30, nationality: "Overseas", role: "Wicketkeeper", basePrice: 0.4 },
  { id: 251, set: "WK4", name: "Tom Latham", country: "New Zealand", age: 33, nationality: "Overseas", role: "Wicketkeeper", basePrice: 1.5 },
  { id: 252, set: "WK4", name: "Andre Fletcher", country: "West Indies", age: 37, nationality: "Overseas", role: "Wicketkeeper", basePrice: 0.6 },

  // FA4
  { id: 253, set: "FA4", name: "Umesh Yadav", country: "India", age: 37, nationality: "IND", role: "Bowler", basePrice: 1.25 },
  { id: 254, set: "FA4", name: "Jaydev Unadkat", country: "India", age: 33, nationality: "IND", role: "Bowler", basePrice: 1.0 },
  { id: 255, set: "FA4", name: "Richard Gleeson", country: "England", age: 37, nationality: "Overseas", role: "Bowler", basePrice: 0.4 },
  { id: 256, set: "FA4", name: "Kuldeep Sen", country: "India", age: 28, nationality: "IND", role: "Bowler", basePrice: 0.6 },
  { id: 257, set: "FA4", name: "Jason Behrendorff", country: "Australia", age: 34, nationality: "Overseas", role: "Bowler", basePrice: 1.5 },
  { id: 258, set: "FA4", name: "Dushmantha Chameera", country: "Sri Lanka", age: 33, nationality: "Overseas", role: "Bowler", basePrice: 1.0 },
  { id: 259, set: "FA4", name: "Jhye Richardson", country: "Australia", age: 28, nationality: "Overseas", role: "Bowler", basePrice: 1.5 },
  { id: 260, set: "FA4", name: "Xavier Bartlett", country: "Australia", age: 26, nationality: "Overseas", role: "Bowler", basePrice: 0.6 },
  { id: 261, set: "FA4", name: "Adam Milne", country: "New Zealand", age: 32, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 262, set: "FA4", name: "William O'Rourke", country: "New Zealand", age: 23, nationality: "Overseas", role: "Bowler", basePrice: 1.5 },

  // UBA4
  { id: 263, set: "UBA4", name: "Karun Nair", country: "India", age: 33, nationality: "IND", role: "Batter", basePrice: 0.4 },
  { id: 264, set: "UBA4", name: "Himmat Singh", country: "India", age: 28, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 265, set: "UBA4", name: "Pukhraj Mann", country: "India", age: 23, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 266, set: "UBA4", name: "Manan Vohra", country: "India", age: 31, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 267, set: "UBA4", name: "Bevon John Jacobs", country: "New Zealand", age: 22, nationality: "Overseas", role: "Batter", basePrice: 0.2 },

  // UAL4
  { id: 298, set: "UAL4", name: "Arshad Khan", country: "India", age: 27, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 299, set: "UAL4", name: "Rishi Dhawan", country: "India", age: 35, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 300, set: "UAL4", name: "Lalit Yadav", country: "India", age: 28, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 301, set: "UAL4", name: "Manvanth Kumar", country: "India", age: 21, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 302, set: "UAL4", name: "Hrithik Shokeen", country: "India", age: 24, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 303, set: "UAL4", name: "Sonu Yadav", country: "India", age: 25, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 304, set: "UAL4", name: "Kamlesh Nagarkoti", country: "India", age: 25, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },

  // UFA4
  { id: 268, set: "UFA4", name: "K.M. Asif", country: "India", age: 31, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 269, set: "UFA4", name: "Akhil Chaudhary", country: "India", age: 22, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 270, set: "UFA4", name: "Kuldip Yadav", country: "India", age: 28, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 271, set: "UFA4", name: "Ankit Singh Rajpoot", country: "India", age: 31, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 272, set: "UFA4", name: "Divesh Sharma", country: "India", age: 24, nationality: "IND", role: "Bowler", basePrice: 0.2 },

  // BA5
  { id: 273, set: "BA5", name: "Rassie van der Dussen", country: "South Africa", age: 36, nationality: "Overseas", role: "Batter", basePrice: 1.5 },
  { id: 274, set: "BA5", name: "Ibrahim Zadran", country: "Afghanistan", age: 24, nationality: "Overseas", role: "Batter", basePrice: 1.0 },

  // AL5
  { id: 275, set: "AL5", name: "Kyle Mayers", country: "West Indies", age: 32, nationality: "Overseas", role: "All-Rounder", basePrice: 1.5 },
  { id: 276, set: "AL5", name: "Deepak Hooda", country: "India", age: 29, nationality: "IND", role: "All-Rounder", basePrice: 0.8 },
  { id: 277, set: "AL5", name: "Mohammad Nabi", country: "Afghanistan", age: 40, nationality: "Overseas", role: "All-Rounder", basePrice: 1.5 },
  { id: 278, set: "AL5", name: "Jayant Yadav", country: "India", age: 34, nationality: "IND", role: "All-Rounder", basePrice: 0.6 },
  { id: 279, set: "AL5", name: "Dan Lawrence", country: "England", age: 27, nationality: "Overseas", role: "All-Rounder", basePrice: 1.0 },
  { id: 280, set: "AL5", name: "Zak Foulkes", country: "New Zealand", age: 22, nationality: "Overseas", role: "All-Rounder", basePrice: 0.4 },
  { id: 281, set: "AL5", name: "Mehidy Hasan Miraz", country: "Bangladesh", age: 27, nationality: "Overseas", role: "All-Rounder", basePrice: 1.0 },

  // FA5
  { id: 282, set: "FA5", name: "Ottneil Baartman", country: "South Africa", age: 31, nationality: "Overseas", role: "Bowler", basePrice: 1.0 },
  { id: 283, set: "FA5", name: "Chetan Sakariya", country: "India", age: 27, nationality: "IND", role: "Bowler", basePrice: 0.6 },
  { id: 284, set: "FA5", name: "Navdeep Saini", country: "India", age: 32, nationality: "IND", role: "Bowler", basePrice: 0.4 },
  { id: 285, set: "FA5", name: "Shivam Mavi", country: "India", age: 26, nationality: "IND", role: "Bowler", basePrice: 0.6 },
  { id: 286, set: "FA5", name: "Kwena Maphaka", country: "South Africa", age: 18, nationality: "Overseas", role: "Bowler", basePrice: 0.6 },
  { id: 287, set: "FA5", name: "Ben Dwarshuis", country: "Australia", age: 30, nationality: "Overseas", role: "Bowler", basePrice: 0.6 },
  { id: 288, set: "FA5", name: "Obed McCoy", country: "West Indies", age: 28, nationality: "Overseas", role: "Bowler", basePrice: 1.25 },
  { id: 289, set: "FA5", name: "Riley Meredith", country: "Australia", age: 28, nationality: "Overseas", role: "Bowler", basePrice: 1.5 },
  { id: 290, set: "FA5", name: "Tim Southee", country: "New Zealand", age: 36, nationality: "Overseas", role: "Bowler", basePrice: 1.5 },
  { id: 291, set: "FA5", name: "Chris Jordan", country: "England", age: 36, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },
  { id: 292, set: "FA5", name: "Tymal Mills", country: "England", age: 32, nationality: "Overseas", role: "Bowler", basePrice: 2.0 },

  // UBA5
  { id: 293, set: "UBA5", name: "Sachin Baby", country: "India", age: 36, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 294, set: "UBA5", name: "Andre Siddarth", country: "India", age: 18, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 295, set: "UBA5", name: "Aarya Desai", country: "India", age: 22, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 296, set: "UBA5", name: "Abhijeet Tomar", country: "India", age: 30, nationality: "IND", role: "Batter", basePrice: 0.2 },
  { id: 297, set: "UBA5", name: "Prayas Ray Barman", country: "India", age: 22, nationality: "IND", role: "Batter", basePrice: 0.2 },

  // UFA5
  { id: 305, set: "UFA5", name: "Himanshu Chauhan", country: "India", age: 22, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 306, set: "UFA5", name: "Ali Khan", country: "USA", age: 34, nationality: "Overseas", role: "Bowler", basePrice: 0.2 },
  { id: 307, set: "UFA5", name: "Abhinandan Singh", country: "India", age: 28, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 308, set: "UFA5", name: "Ashok Sharma", country: "India", age: 22, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 309, set: "UFA5", name: "Avinash Singh", country: "India", age: 26, nationality: "IND", role: "Bowler", basePrice: 0.2 },
  { id: 310, set: "UFA5", name: "Eshan Malinga", country: "Sri Lanka", age: 24, nationality: "Overseas", role: "Bowler", basePrice: 0.4 },

  // UAL5
  { id: 311, set: "UAL5", name: "Sumit Kumar", country: "India", age: 29, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 312, set: "UAL5", name: "Harsh Tyagi", country: "India", age: 25, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 313, set: "UAL5", name: "Ramakrishna Ghosh", country: "India", age: 27, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 314, set: "UAL5", name: "Raj Limbani", country: "India", age: 20, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 315, set: "UAL5", name: "Ripal Patel", country: "India", age: 29, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 316, set: "UAL5", name: "Auqib Dar", country: "India", age: 28, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 317, set: "UAL5", name: "Tripurana Vijay", country: "India", age: 23, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
  { id: 318, set: "UAL5", name: "Ravi Yadav", country: "India", age: 27, nationality: "IND", role: "All-Rounder", basePrice: 0.2 },
];

RAW_PLAYERS.forEach(player => {
  player.age += 2;
});

export function validatePlayers(list = RAW_PLAYERS) {
  const seenIds = new Set();
  const issues = [];

  for (const p of list) {
    if (!p || typeof p.id === "undefined" || !p.name || !p.set) {
      issues.push({ reason: "missing_required_fields", player: p });
      continue;
    }
    if (seenIds.has(p.id)) {
      issues.push({ reason: "duplicate_id", id: p.id, name: p.name });
    }
    seenIds.add(p.id);
  }

  return { valid: issues.length === 0, count: list.length, uniqueIds: seenIds.size, issues };
}

export function createAuctionQueue({ shuffleWithinSet = false } = {}) {
  const cloned = RAW_PLAYERS.map((p, idx) => ({
    ...p,
    id: p.id ?? idx + 1,
    status: "upcoming",
    soldTo: null,
    soldPrice: null,
  }));

  if (!shuffleWithinSet) {
    return cloned;
  }

  const grouped = new Map();
  for (const player of cloned) {
    if (!grouped.has(player.set)) grouped.set(player.set, []);
    grouped.get(player.set).push(player);
  }

  const ordered = [];
  for (const [, group] of grouped) {
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
    ordered.push(...group);
  }

  return ordered;
}

export { RAW_PLAYERS };