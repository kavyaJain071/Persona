"""Built-in aptitude questions.

Each row is (question, correct option, three wrong options, explanation). The
options are shuffled into a fixed order when seeded. Ids come from the position
in the list, so add new questions at the end and never reorder.
"""
import random


_QUANTITATIVE = [
    ("A price rises from 400 to 500. What is the percentage increase?", "25%", ["20%", "30%", "15%"], "Increase 100 on 400 is 100/400 = 25%."),
    ("What is 15% of 260?", "39", ["36", "42", "45"], "10% is 26 and 5% is 13, giving 39."),
    ("A number is increased by 20% and then decreased by 20%. What is the net change?", "4% decrease", ["No change", "4% increase", "2% decrease"], "1.2 x 0.8 = 0.96, a 4% fall."),
    ("An item bought for 800 is sold for 920. What is the profit percentage?", "15%", ["12%", "13%", "18%"], "Profit 120 on cost 800 is 15%."),
    ("A shopkeeper gives a 10% discount on a marked price of 1500. What is the selling price?", "1350", ["1400", "1300", "1485"], "10% of 1500 is 150."),
    ("Two successive discounts of 20% and 10% equal a single discount of:", "28%", ["30%", "25%", "32%"], "0.8 x 0.9 = 0.72, so 28% off."),
    ("Simple interest on 5000 at 8% a year for 3 years is:", "1200", ["1000", "1500", "400"], "5000 x 8 x 3 / 100 = 1200."),
    ("Compound interest on 10000 at 10% a year for 2 years, compounded yearly, is:", "2100", ["2000", "2200", "1210"], "10000 x 1.1 x 1.1 = 12100, so the interest is 2100."),
    ("The ratio of boys to girls is 3:2 in a class of 40. How many girls are there?", "16", ["24", "15", "20"], "Girls are 2/5 of 40."),
    ("If a:b = 2:3 and b:c = 4:5, then a:c is:", "8:15", ["2:5", "6:20", "3:5"], "a:b:c = 8:12:15."),
    ("The average of 12, 18, 24 and 30 is:", "21", ["20", "22", "24"], "Total 84 over 4."),
    ("The average of 5 numbers is 20. One number, 40, is removed. The new average is:", "15", ["16", "18", "12"], "Total 100 - 40 = 60, over 4 numbers."),
    ("A car covers 150 km in 2.5 hours. Its speed is:", "60 km/h", ["55 km/h", "65 km/h", "75 km/h"], "150 / 2.5 = 60."),
    ("Convert 72 km/h into metres per second.", "20 m/s", ["18 m/s", "25 m/s", "72 m/s"], "Multiply by 5/18."),
    ("A 120 m train at 54 km/h passes a pole in:", "8 seconds", ["6 seconds", "10 seconds", "12 seconds"], "54 km/h is 15 m/s, and 120 / 15 = 8."),
    ("Half a journey is driven at 40 km/h and the other half (equal distance) at 60 km/h. The average speed is:", "48 km/h", ["50 km/h", "45 km/h", "52 km/h"], "2 x 40 x 60 / (40 + 60) = 48."),
    ("A can finish a job in 10 days and B in 15 days. Together they take:", "6 days", ["5 days", "12.5 days", "8 days"], "1/10 + 1/15 = 1/6."),
    ("6 workers build a wall in 12 days. At the same rate, 9 workers take:", "8 days", ["18 days", "9 days", "6 days"], "72 worker-days / 9 = 8."),
    ("A pipe fills a tank in 4 hours and another empties it in 12 hours. With both open it fills in:", "6 hours", ["8 hours", "3 hours", "5 hours"], "1/4 - 1/12 = 1/6."),
    ("What is the next multiple of both 12 and 18 after 36?", "72", ["54", "90", "108"], "The LCM is 36, so the next is 72."),
    ("The highest common factor of 84 and 126 is:", "42", ["21", "14", "63"], "84 = 2x42 and 126 = 3x42."),
    ("Which of these is divisible by 9?", "7254", ["6124", "8132", "5003"], "7+2+5+4 = 18, a multiple of 9."),
    ("What is the remainder when 2^10 is divided by 7?", "2", ["1", "4", "3"], "1024 = 7 x 146 + 2."),
    ("Solve for x: 3x + 7 = 31.", "8", ["7", "9", "12"], "3x = 24."),
    ("The sum of two numbers is 25 and their difference is 7. The larger is:", "16", ["18", "9", "14"], "(25 + 7) / 2."),
    ("A father is 30 years older than his son. In 5 years he will be twice as old. The son is now:", "25", ["20", "30", "15"], "s + 35 = 2(s + 5) gives s = 25."),
    ("The area of a rectangle 12 m by 7 m is:", "84 sq m", ["38 sq m", "96 sq m", "72 sq m"], "12 x 7."),
    ("The perimeter of a square with area 144 sq cm is:", "48 cm", ["36 cm", "24 cm", "72 cm"], "Side 12, times 4."),
    ("The circumference of a circle of radius 7 cm (use 22/7) is:", "44 cm", ["154 cm", "22 cm", "88 cm"], "2 x 22/7 x 7."),
    ("Two fair dice are rolled. The probability of a total of 7 is:", "1/6", ["1/12", "5/36", "1/9"], "6 of 36 outcomes."),
    ("A card is drawn from 52. The probability of a king or a heart is:", "4/13", ["17/52", "1/4", "1/13"], "4 + 13 - 1 = 16 of 52."),
    ("A bag has 3 red and 5 blue balls. The probability that two drawn without replacement are both red is:", "3/28", ["9/64", "3/8", "1/4"], "3/8 x 2/7."),
    ("In how many ways can the letters of CODE be arranged?", "24", ["12", "16", "4"], "4! = 24."),
    ("How many ways can 2 students be chosen from 6?", "15", ["30", "12", "36"], "6 x 5 / 2."),
    ("How many handshakes happen if 10 people each shake hands once with everyone else?", "45", ["90", "50", "20"], "10 x 9 / 2."),
    ("The sum of the first 20 natural numbers is:", "210", ["200", "190", "420"], "20 x 21 / 2."),
    ("The 10th term of 3, 7, 11, 15, ... is:", "39", ["43", "36", "40"], "3 + 9 x 4."),
    ("A mixture of 40 litres has milk and water in 3:1. Water to add for a 3:2 ratio is:", "10 litres", ["5 litres", "8 litres", "20 litres"], "Milk 30 needs water 20; there are 10."),
    ("After a 25% raise a salary is 45000. The old salary was:", "36000", ["33750", "35000", "38000"], "45000 / 1.25."),
    ("A sells to B at 10% profit and B sells to C at 10% loss. If A paid 1000, C pays:", "990", ["1000", "1010", "900"], "1100 less 10% is 990."),
]

_LOGICAL = [
    ("Next in the series: 2, 6, 12, 20, 30, ?", "42", ["40", "36", "44"], "Differences rise by 2: 4, 6, 8, 10, 12."),
    ("Next in the series: 3, 9, 27, 81, ?", "243", ["162", "216", "324"], "Each term is three times the last."),
    ("Next in the series: 1, 1, 2, 3, 5, 8, ?", "13", ["11", "12", "16"], "Each term is the sum of the previous two."),
    ("Next in the series: 1, 4, 9, 16, 25, ?", "36", ["30", "34", "49"], "Square numbers."),
    ("Next in the series: 2, 3, 5, 7, 11, ?", "13", ["12", "14", "15"], "Prime numbers."),
    ("Next in the series: 80, 40, 20, 10, ?", "5", ["0", "2", "8"], "Halve each time."),
    ("Next in the series: 7, 10, 8, 11, 9, 12, ?", "10", ["13", "11", "15"], "Alternately add 3 and subtract 2."),
    ("Next in the letter series: A, C, F, J, ?", "O", ["M", "N", "P"], "Gaps grow by one: 2, 3, 4, 5."),
    ("Next in the letter series: Z, X, V, T, ?", "R", ["S", "Q", "P"], "Go back two letters each time."),
    ("If CAT is coded as DBU, then DOG is coded as:", "EPH", ["CNF", "EPG", "FQI"], "Each letter moves forward by one."),
    ("If in a code BOOK is 2-15-15-11, then CAB is:", "3-1-2", ["2-1-3", "3-2-1", "4-2-3"], "Each letter is its place in the alphabet."),
    ("Which one does not belong: Apple, Mango, Potato, Banana?", "Potato", ["Apple", "Mango", "Banana"], "The others are fruits."),
    ("Which number does not belong: 16, 25, 36, 45?", "45", ["16", "25", "36"], "The others are perfect squares."),
    ("Book is to Reading as Fork is to:", "Eating", ["Kitchen", "Spoon", "Cooking"], "An object and what it is used for."),
    ("Doctor is to Hospital as Teacher is to:", "School", ["Student", "Book", "Lesson"], "A worker and their workplace."),
    ("All roses are flowers. Some flowers fade quickly. Which must be true?", "All roses are flowers", ["Some roses fade quickly", "All flowers are roses", "No rose fades quickly"], "The fading flowers need not include any rose."),
    ("All A are B. All B are C. Which follows?", "All A are C", ["All C are A", "Some B are not C", "No C is A"], "Inclusion carries through."),
    ("No pen is a pencil. All pencils are tools. Which follows?", "Some tools are not pens", ["No tool is a pen", "All pens are tools", "Some pens are pencils"], "Pencils are tools and are not pens (given pencils exist)."),
    ("If it rains, the ground gets wet. The ground is not wet. So:", "It did not rain", ["It rained", "It may have rained", "The ground is dry because of the sun"], "Contrapositive of the statement."),
    ("Ravi walks 3 km north, turns right and walks 4 km. How far is he from the start?", "5 km", ["7 km", "1 km", "6 km"], "A 3-4-5 right triangle."),
    ("Facing north, you turn right, right again, then left. You now face:", "East", ["South", "West", "North"], "North to east to south to east."),
    ("Meena walks 10 m south, 10 m west, then 10 m north. Where is she from the start?", "10 m west", ["10 m east", "10 m south", "At the start"], "South and north cancel."),
    ("Pointing to a man, Asha says, 'He is the son of my mother's only son.' The man is Asha's:", "Nephew", ["Brother", "Son", "Cousin"], "Her mother's only son is her brother."),
    ("A is B's sister. C is B's mother. D is C's father. How is A related to D?", "Granddaughter", ["Daughter", "Grandmother", "Niece"], "A is C's daughter."),
    ("P is taller than Q. R is shorter than Q. S is taller than P. Who is the shortest?", "R", ["Q", "P", "S"], "S > P > Q > R."),
    ("In a row of 30 students, Kiran is 12th from the left. Kiran's place from the right is:", "19th", ["18th", "20th", "17th"], "30 - 12 + 1."),
    ("Five people sit in a row. B is left of D. A is at the left end. C is between B and D. E is at the right end. Who is in the middle?", "C", ["B", "D", "A"], "The order is A, B, C, D, E."),
    ("If today is Wednesday, what day is it 100 days from now?", "Friday", ["Thursday", "Saturday", "Monday"], "100 mod 7 is 2."),
    ("What is the angle between the hands of a clock at 3:00?", "90 degrees", ["75 degrees", "105 degrees", "60 degrees"], "A quarter of the circle."),
    ("What is the angle between the hands of a clock at 3:30?", "75 degrees", ["90 degrees", "60 degrees", "105 degrees"], "Minute hand at 180, hour hand at 105."),
    ("A cube painted on all faces is cut into 27 equal cubes. How many have exactly two painted faces?", "12", ["8", "6", "1"], "One on each of the 12 edges."),
    ("In the same 27-cube cut, how many small cubes have no paint?", "1", ["0", "6", "8"], "Only the centre cube."),
    ("Statement: 'Please do not feed the animals.' Which assumption is implied?", "Some visitors might feed the animals", ["The animals are never hungry", "Feeding is rewarded", "There are no visitors"], "A request assumes the action could happen."),
    ("A snail climbs 3 m each day and slips 2 m each night up a 10 m wall. On which day does it reach the top?", "8th", ["10th", "7th", "9th"], "After 7 nights it is at 7 m and climbs the last 3 m on day 8."),
    ("Which figure has the most sides: pentagon, octagon, hexagon or heptagon?", "Octagon", ["Pentagon", "Hexagon", "Heptagon"], "An octagon has eight."),
    ("If + means x and x means +, what is 5 + 3 x 2?", "17", ["25", "11", "13"], "It reads 5 x 3 + 2."),
    ("Find the missing number: 4, 9, 19, 39, ?", "79", ["59", "78", "69"], "Double and add one."),
    ("Find the missing number: 1, 8, 27, 64, ?", "125", ["81", "100", "216"], "Cube numbers."),
    ("Tom is heavier than Sam. Sam is heavier than Lee. Lee is heavier than Tom. If the first two are true, the third is:", "False", ["True", "Uncertain", "Both true and false"], "The first two give Tom heavier than Lee."),
    ("Find the odd one out: 121, 144, 169, 200.", "200", ["121", "144", "169"], "The others are perfect squares."),
]

_VERBAL = [
    ("Choose the synonym of 'abundant'.", "plentiful", ["scarce", "narrow", "expensive"], "Abundant means present in large amounts."),
    ("Choose the synonym of 'diligent'.", "hard-working", ["careless", "clever", "proud"], "A diligent person works carefully and steadily."),
    ("Choose the synonym of 'concise'.", "brief", ["lengthy", "unclear", "polite"], "Concise means short and clear."),
    ("Choose the synonym of 'candid'.", "frank", ["secretive", "sweet", "hesitant"], "Candid means open and honest."),
    ("Choose the synonym of 'mitigate'.", "lessen", ["worsen", "imitate", "measure"], "To mitigate is to make less severe."),
    ("Choose the antonym of 'expand'.", "contract", ["extend", "explain", "increase"], "Contract means to become smaller."),
    ("Choose the antonym of 'transparent'.", "opaque", ["clear", "thin", "bright"], "Opaque blocks light."),
    ("Choose the antonym of 'reluctant'.", "eager", ["unwilling", "slow", "doubtful"], "Reluctant means unwilling."),
    ("Choose the antonym of 'frugal'.", "wasteful", ["careful", "poor", "simple"], "Frugal means careful with money."),
    ("Choose the antonym of 'obscure'.", "well known", ["hidden", "dim", "vague"], "Obscure means little known."),
    ("Which is spelled correctly?", "accommodate", ["acommodate", "accomodate", "acomodate"], "Two c's and two m's."),
    ("Which is spelled correctly?", "separate", ["seperate", "separete", "seprate"], "There is 'a rat' in separate."),
    ("Which is spelled correctly?", "necessary", ["neccessary", "necesary", "neccesary"], "One c and two s's."),
    ("Fill in the blank: She has lived here ___ 2019.", "since", ["for", "from", "during"], "'Since' goes with a starting point."),
    ("Fill in the blank: He is good ___ mathematics.", "at", ["on", "with", "of"], "The phrase is 'good at'."),
    ("Fill in the blank: Neither of the answers ___ correct.", "is", ["are", "were being", "have"], "'Neither of' takes a singular verb in formal English."),
    ("Fill in the blank: If I ___ more time, I would learn Spanish.", "had", ["have", "will have", "am having"], "The second conditional uses the past tense."),
    ("Fill in the blank: The committee ___ its decision yesterday.", "announced", ["announce", "has announce", "announcing"], "'Yesterday' needs the simple past."),
    ("Fill in the blank: She is taller ___ her brother.", "than", ["then", "that", "to"], "Comparisons use 'than'."),
    ("Fill in the blank: Each of the students ___ a laptop.", "has", ["have", "are having", "were"], "'Each' is singular."),
    ("Choose the correct sentence.", "He doesn't know the answer.", ["He don't know the answer.", "He doesn't knows the answer.", "He not know the answer."], "Third person singular takes 'doesn't' and the base verb."),
    ("Choose the correct sentence.", "I have been working here for two years.", ["I am working here since two years.", "I work here since two years.", "I have working here for two years."], "Present perfect continuous with 'for' and a period."),
    ("Choose the correct sentence.", "The team and the manager are meeting today.", ["The team and the manager is meeting today.", "The team and the manager meets today.", "The team and the manager was meet today."], "Two joined subjects take a plural verb."),
    ("Which word correctly completes: 'The medicine had no ___ on him.'", "effect", ["affect", "effective", "affection"], "'Effect' is the noun."),
    ("Which word correctly completes: 'The team lost ___ focus.'", "its", ["it's", "it is", "its'"], "'Its' is the possessive."),
    ("The idiom 'break the ice' means:", "start a friendly conversation", ["cause damage", "end a friendship", "solve a puzzle"], "It eases first-meeting awkwardness."),
    ("The idiom 'once in a blue moon' means:", "very rarely", ["every month", "at night", "suddenly"], "A blue moon is uncommon."),
    ("The idiom 'on the same page' means:", "in agreement", ["reading together", "very busy", "confused"], "Sharing the same understanding."),
    ("One word for 'a person who speaks two languages':", "bilingual", ["monolingual", "linguist", "translator"], "'Bi' means two."),
    ("One word for 'something that cannot be avoided':", "inevitable", ["invisible", "incredible", "optional"], "Inevitable means certain to happen."),
    ("Change to passive voice: 'The intern wrote the report.'", "The report was written by the intern.", ["The report is written by the intern.", "The intern was written by the report.", "The report has wrote by the intern."], "Past tense stays past in the passive."),
    ("Change to reported speech: She said, 'I am busy.'", "She said that she was busy.", ["She said that I am busy.", "She says that she was busy.", "She said that she is being busy."], "The tense shifts back one step."),
    ("Which sentence is most appropriate in a work email?", "Could you please share the file when you have a moment?", ["Send file now.", "Hey, gimme that file.", "I want the file, ok?"], "It is polite and clear."),
    ("Rearrange: (P) the deadline (Q) we met (R) despite (S) the delays.", "Q P R S", ["P Q R S", "R S P Q", "Q R P S"], "'We met the deadline despite the delays.'"),
    ("Read: 'Sales rose in March after the price cut, although fewer shops were open.' What can be concluded?", "Sales rose while fewer shops were open", ["More shops opened in March", "Sales fell after the price cut", "Prices rose in March"], "The sentence states both facts directly."),
    ("Choose the word closest in meaning to 'ambiguous'.", "unclear", ["ambitious", "certain", "huge"], "Ambiguous means open to more than one meaning."),
    ("Choose the word closest in meaning to 'persevere'.", "persist", ["surrender", "preserve", "pretend"], "To persevere is to keep going."),
    ("Fill in the blank: We look forward to ___ from you.", "hearing", ["hear", "heard", "be hear"], "'Look forward to' is followed by the -ing form."),
    ("Fill in the blank: He apologised ___ being late.", "for", ["of", "about to", "on"], "We apologise for something."),
    ("Which article completes: 'She is ___ honest person.'", "an", ["a", "the", "no article"], "'Honest' starts with a vowel sound."),
]

CATEGORIES = ("quantitative", "logical", "verbal")


def _build() -> list[dict]:
    questions = []
    for category, rows in zip(CATEGORIES, (_QUANTITATIVE, _LOGICAL, _VERBAL)):
        for number, (question, correct, wrong, explanation) in enumerate(rows, 1):
            question_id = f"apt-{category[:3]}-{number:02d}"
            options = [correct, *wrong]
            random.Random(question_id).shuffle(options)
            questions.append({
                "id": question_id,
                "category": category,
                "question": question,
                "options": options,
                "answer": options.index(correct),
                "explanation": explanation,
            })
    return questions


APTITUDE_QUESTIONS = _build()
