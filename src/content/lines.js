// Every spoken line in the game. Pure data: tools/export_lines.mjs reads this file to know what to record.

const SLOT_WORD = ['morning', 'afternoon', 'evening', 'night'];
const LINES = {
  isla: {
    chat: ['{name}, isn\'t this fun?', 'I love the castle in the {tod}, {name}.', '{name}, shall we have a tea party later?'],
    hello: ["Hello! I'm Princess Tindra!", 'I can make snowflakes!', "Brrr! Isn't the castle lovely?", 'Hello, friend!', 'Would you like to see some magic?'],
    sleepy: ['Mmm... five more minutes...', 'Zzz...'],
    go: ['Off to the {room}!', 'To the {room} I go!', 'Coming!', 'The {room}? Lovely!'],
    here: ["I'm already here!", "I'm right here!"],
    greet: ['Good {tod}, {name}!', 'Oh, {name}! How lovely to see you!', 'Hello, {name}!'],
    reply: ['Hello, {name}!', 'Good {tod}, {name}!', 'Hi, {name}!'],
    verb: { eat: ['Yum! Toast with jam!', 'Breakfast time!'], sit: ['The royal throne!', 'I will be a very kind princess today.'], magic: ['Snowflakes, dance!', 'Let it snow, just a little!'], sleep: ['Goodnight, everyone.', 'Sweet dreams...'], brush: ['Brush, brush, brush!'], dance: ['Twirl!', 'La la la!'], look: ['Ooh, how pretty!'], play: ["Let's play!"], stir: ['Stir, stir, stir!'], bake: ['Cookies!'], splash: ['Splash!'], read: ['Once upon a time...'], tea: ['Iced tea for me, please. Very iced!', 'A sugar cube shaped like a snowflake. Perfect!', 'I said we should have a tea party!'] },
  },
  nocturna: {
    chat: ['{name}, you look positively dramatic today.', 'Did you hear that, {name}? A bat sneezed.', '{name}, would you like to learn a spell?'],
    hello: ['I am Nocturna, the Night Witch!', 'Mwa-ha-ha! Oh... hello, dear.', 'The night is my favorite time.', 'Would you like to see a spell?'],
    sleepy: ['Shh. Witches need their beauty sleep.', 'Zzz...'],
    go: ['To the {room}! Away!', 'The {room}? How delightfully dramatic.', 'I shall swoop there at once.'],
    here: ['I am already here, darling.'],
    greet: ['Ah, {name}. We meet again!', 'Good {tod}, {name}. Mwa-ha-ha!', 'Hello, {name}. Do not touch my cauldron.'],
    reply: ['Hmph. Hello, {name}.', 'Good {tod}, {name}.', 'Ah, {name}. Delightful.'],
    verb: { brew: ['Bubble, bubble, pot of purple!', 'A pinch of moonlight...'], bake: ['Moon cookies! Only a little bit spooky.'], magic: ['Stars, appear!', 'Behold! Sparkles!'], nap: ['Wake me when the moon is up.'], stir: ['Stir, stir. Mwa-ha-ha.'], read: ['Ah, my spell book.'], look: ['Hmm. Interesting.'], eat: ['Mmm, spooky soup.'], sit: ['Now this is a proper chair.'], dance: ['A dramatic twirl!'], tea: ['Moonberry tea. My favorite.', 'A little sugar, and a little bit spooky.', 'Pass the bat-shaped biscuits, darling.'] },
  },
  mochi: {
    chat: ['{name}... snack?', 'Mmm. {name}. Nice {tod}.', '{name}. You are my friend.'],
    hello: ['Hello. I am Mochi.', 'Mmm... do you have a snack?', 'I love warm baths.', 'This is my clementine hat.', 'Mmm. Warm sun. Good nap.', 'I am not slow. I am relaxed.', 'My hat is a clementine. Do not eat it. I tried.', 'Mmm. Have you met my friend? She is a princess.'],
    sleepy: ['Zzz...', 'Mmm... cozy...'],
    go: ['Mmm. Okay. Going.', 'The {room}. Okay.', 'Slowly, slowly.'],
    here: ['I am already here. Mmm.'],
    greet: ['Oh. Hi, {name}.', '{name}. Friend.'],
    reply: ['Hi, {name}.', 'Mmm. Hello, {name}.'],
    dragon: ['Rawr! I am a dragon now.', 'Mmm. Big wings. Very majestic.', 'Behold. Dragon Mochi.'],
    undragon: ['Mmm. Capybara again. Cozy.', 'Poof. Back to snacks.'],
    verb: { eat: ['Munch munch munch.', 'Snack time.'], bathe: ['Ahh. Warm bath.', 'So relaxing.'], sleep: ['Nap time.', 'Zzz...'], magic: ['Bubbles...'], look: ['Hmm.'], drink: ['Slurp.'], tea: ['Mmm. Cake.', 'Slurp. Warm tea. Cozy.', 'Is there more cake? Asking for me.'] },
  },
  stardust: {
    chat: ['{name}! Want to see me prance?', '{name}, my mane is extra sparkly today!', 'Neigh! {name}, let\'s play tag!'],
    hello: ["Neigh! I'm Stardust!", "Let's go galloping!", 'My horn is very sparkly!', 'Want to see a rainbow?'],
    sleepy: ['Zzz... neigh... zzz...', 'Mmm, sleepy unicorn.'],
    go: ['Giddy-up! To the {room}!', 'Clip-clop, clip-clop!', 'Race you to the {room}!'],
    here: ["I'm already here! Neigh!"],
    greet: ['Neigh! Hi, {name}!', '{name}! Want to play?'],
    reply: ['Neigh! Hello, {name}!', 'Hi, {name}!'],
    verb: { eat: ['Carrots! My favorite!', 'Crunch crunch!'], prance: ['Wheee! Galloping!', 'Look at me go!'], sleep: ['Goodnight, stable.'], magic: ['Rainbow time!'], drink: ['Slurp!'], tea: ['Rainbow sprinkles on my cupcake!', 'Neigh! Carrot cake!', 'Can unicorns have two cupcakes?'] },
  },
  iris: {
    chat: ['{name}, you\'re my sparkle friend!', 'Guess what, {name}? I found a rainbow!', '{name}! Look how fast my wings go!'],
    hello: ["Hi hi hi! I'm Iris!", 'I make rainbows!', 'Sparkle, sparkle!', "I'm a rainbow fairy!"],
    sleepy: ['Zzz... sparkle... zzz...', 'Nighty-night...'],
    go: ['Whee! To the {room}!', 'Flutter, flutter!', 'Zoom!'],
    here: ["I'm already here! Hee hee!"],
    greet: ['{name}! Sparkle hug!', 'Hi hi, {name}!'],
    reply: ['Hi hi, {name}!', 'Yay, {name}!'],
    verb: { water: ['Drink up, flowers!', 'Grow, grow, grow!'], rainbow: ['A rainbow for the throne room!', 'Red, orange, yellow...'], magic: ['Rainbow sparkles!'], stargaze: ['I see a twinkly star!', 'Look! A shooting star!'], sleep: ['Nighty-night!'], brush: ['Rainbow braids!'], sparkle: ['Sparkle, sparkle!'], dance: ['Twirly whirly!'], tea: ['A tiny cup for a tiny fairy!', 'I put a rainbow in my tea!', 'Hee hee! The bubbles tickle!'] },
  },
};
LINES.julia = {
  chat: ['{name}, you look fabulous. Almost as fabulous as me.', 'Walk with me, {name}. We have a castle to run.', '{name}, I have a plan, and it is brilliant.'],
  hello: ["Hello, darling. I'm Queen Julia.", 'The queen bee has arrived.', 'Everything under control? Good. I am in charge.', 'Oh, hello! Lucky you.', "Has anyone seen my princess? She's always off on an adventure.", 'Sweetie, a queen never runs. Unless there is cake.', 'I have forty gowns, darling. Forty-one, if you count the sparkly one.'],
  sleepy: ['Beauty sleep, sweetie. Do not disturb.', 'Zzz...'],
  go: ['The {room}? Make way!', 'On my way, darling.', 'The {room}. Time for an entrance.'],
  here: ["I'm already here, sweetie. Keep up."],
  greet: ['Well, hello, {name}.', 'Good {tod}, {name}. You may carry on.', '{name}! There you are.'],
  reply: ['Hello, {name}, darling.', 'Good {tod}, {name}.', 'Mm-hmm. Hi, {name}.'],
  dragon: ['Now THAT is an entrance, darling.', 'My dragon! Magnificent.', 'Oh, I love it when you do that.'],
  verb: { eat: ['First coffee. Then the castle.', 'A croissant fit for a queen.'], look: ['Who painted this? It is fabulous.', 'This gallery needs more portraits of me.'], sit: ['Court is in session.', 'Now. Who needs something fixed?'], sing: ['La la laaa! Thank you, thank you.', 'A little song for the moon.'], dance: ['Watch and learn, darlings.'], idle: ['Everything is under control.'], tea: ['Pinkies up, darlings.', 'Earl Grey, darling. Fit for a queen.', 'Clementine, sweetie, this is a marvellous party.'] },
};
LINES.clementine = {
  chat: ['{name}, wanna play princesses?', '{name}! Look at my dress!', '{name}, I am the boss of this castle. Okay?'],
  hello: ["Hi! I'm Princess Clementine!", 'Do you like my dress? I have four!', "I'm a princess. And a little bit spooky.", "Let's go on an adventure!", "I have a cape made of moonlight. It's very spooky.", "I'm the boss of this castle. Mommy says I'm the boss of bedtime too. Not true.", 'Want to see my twirl? I can twirl a hundred times!', "Shh. I'm being a spooky princess. Boo!", "When I grow up I'm going to be a queen. And a witch. Both!"],
  sleepy: ['Five more minutes...', 'Zzz...'],
  go: ['To the {room}! Follow me!', 'Race you to the {room}!', 'Okay! Coming!'],
  here: ["I'm already here, silly!"],
  greet: ['Hi, {name}!', '{name}! Play with me!', 'Good {tod}, {name}!'],
  reply: ['Hi, {name}!', 'Hello, {name}! Look at my dress!'],
  verb: { eat: ['Pancakes! Yum!', 'Can I have more syrup?'], dance: ['Twirl, twirl, twirl!', 'Look how big my dress goes!'], magic: ['Abracadabra! Spooky sparkles!', 'Nocturna, teach me another spell!'], look: ['Ooh. Fancy.'], tea: ['More cake, please!', 'This is the best tea party ever!', 'Pinkies up! Like Mommy!'] },
};
// ---- the second tier (version 38): Mum, the village girl, the stable boy and Moth ----
LINES.mum = {
  chat: ['{name}, have you had your supper?', 'Sit yourself down, {name}. You look worn out.', '{name}, wipe your feet, love.'],
  hello: ["Welcome to the inn, love! There's soup on the stove.", 'Wipe your feet, dear. Those cobbles are muddy.', "Have you seen my girl? She's never where I left her.",
    'Busy, busy! The whole village is hungry today.', "A song, a story and a bowl of soup. That's what an inn is for.", 'The castle folk always bring the best stories.', "Kettle's on, love. There's always room for one more at the inn.", 'Mind the step, dear. And mind my pies!', 'Have you eaten? You look peaky. Here, take a bun.', 'That girl of mine has gone exploring again. Bless her.'],
  sleepy: ['Mmm... the bread can wait till morning...', 'Zzz...'],
  go: ['Off to the {room}, then.', 'The {room}? Right you are.', 'Coming, love!'],
  here: ["I'm right here, love."],
  greet: ['Hello there, {name}!', 'Well, look who it is! Hello, {name}!', 'Welcome, {name}!'],
  reply: ['Hello, {name}, love!', 'There you are, {name}!'],
  verb: { tea: ['What a lovely spread, Clementine.', 'Mind the crumbs, my lambs.'], stir: ['A pinch of salt and a pinch of love.', 'Soup for the whole village!'], bake: ['Fresh bread for the castle!', 'Mind the oven, dear. It bites.'], sleep: ['Goodnight, my lambs.', 'Lights out, everyone.'], eat: ['Ah. A sit-down at last.'] },
};
LINES.girl = {
  chat: ['{name}, wanna explore?', '{name}, have you ever seen a dragon? Up close?', '{name}, I found a secret path!'],
  hello: ["Hi! Did you come from the castle? What's it like inside?", "I'm going to be an explorer. Or a baker. Maybe both!", 'Mum says I ask too many questions. Is that a question?',
    'Do you think the bell tower has bats? I think it has bats.', 'I found a shiny pebble. It might be magic. Probably not. Maybe!', "One day I'll go to the forest. Not today. But one day.", "Did you know there's a secret tunnel under the castle? Probably.", "I found a shell shaped like a heart. It's for my best friend!", "I'm going to climb the bell tower one day. When Mum isn't looking.", "Clementine is my best friend. She's a real princess!"],
  sleepy: ['Just one more story...', 'Zzz...'],
  go: ['To the {room}! Race you!', 'Ooh, the {room}! Coming!', 'Okay, okay! Coming!'],
  here: ["I'm already here! Look!"],
  greet: ['Hi, {name}!', '{name}! Come and play!', "Ooh! It's {name}!"],
  reply: ['Hi, {name}!', 'Hello, {name}!'],
  verb: { tea: ['Can I have the pink cake?', 'This is the fanciest tea ever!'], play: ['Hopscotch! One, two, three!', "Tag! You're it!"], dance: ['Spin, spin, spin!', 'Clementine, watch this!'], eat: ["Mum's soup is the best soup.", 'Can I have seconds?'], sleep: ['Night night, Mum.'], look: ['What is that up there?'] },
};
LINES.stableboy = {
  chat: ['{name}, the horses like you.', '{name}, do you want to brush a pony?', '{name}... um. Hello again.'],
  hello: ['Oh! Hello. Sorry, I was talking to the horses.', "Shh. The foal is sleeping. Isn't she tiny?", 'The horses like it when you hum to them. Hmm hmm hmm.',
    "I'm not scared of anything. Except geese.", 'I brushed every horse today. Twice.', 'Mochi can visit the stable any time. The horses like him.', "The ponies like the princess best. Don't tell the queen.", 'Clover chased a goose today. The goose won.', "Um. Hello. Do you want to pat a pony? They're very gentle.", "I'm saving up for a saddle with stars on it."],
  sleepy: ['Shh... the horses are dreaming...', 'Zzz...'],
  go: ['The {room}? Okay.', 'Um, coming!', 'To the {room}, then.'],
  here: ["I'm, um, here already."],
  greet: ['Oh! H-hello, {name}.', 'Hello, {name}.', 'Hi, {name}.'],
  reply: ['Oh! Hello, {name}.', 'Hi, {name}.'],
  verb: { tea: ['I washed my hands. Twice.', 'The horses would love these biscuits.'], brush: ['There you go. All shiny.', 'Hold still, Stardust. Nearly done.'], look: ['Fresh water for everyone.', 'Is that a hawk? No. Just a cloud.'], sleep: ['Goodnight, horses.'], eat: ['An apple for me, and an apple for the pony.'] },
};
LINES.moth = {
  chat: ['{name}. Do you believe in spells?', 'Hmm. {name}, you may stay. For now.', "{name}, don't touch my hat."],
  hello: ['I am a witch. A young one. It still counts.', "I wasn't watching you. I was watching the moon.", 'My cat is around here somewhere.',
    'Oh. It is you.', 'Shh. The moon is listening.', 'I was practising. You did not see anything.', 'My hat is not too big. My head is too small.',
    'Want to see a spell? Later. Maybe.', 'Nocturna says I am her best student. Her only student.', 'Boo. Did I scare you? No? Hmph.', 'Do not touch the cauldron. It bites. Sometimes.', 'I made a potion that turns things purple. Do not ask how I know.', 'Clementine is the only princess I like. Do not tell her.'],
  // her real name, said rarely: only at home in her hideout or at night (Sam, version 43)
  name: ["Tansy. That's my real name. Shh."],
  sleepy: ['I am not tired. I am resting my eyes.', 'Zzz...'],
  go: ['The {room}. Fine.', 'If I must. The {room}.', 'Coming. Slowly.'],
  here: ['I am already here. Obviously.'],
  greet: ['Oh. Hello, {name}.', 'Greetings, {name}.', 'Hmm. {name}.'],
  reply: ['Hello, {name}.', 'Hmph. Hi, {name}.'],
  verb: { tea: ['Moonflower honey in mine, please.', 'I suppose this is... nice.'], read: ['Page three hundred and twelve. Toad spells.', 'Shh. I am reading.'], look: ['This painting has secrets. I can tell.'], magic: ['Stars, turn.', 'Watch closely. Nocturna taught me this one.'], stargaze: ['That one is the Owl. That one is the Teacup.', 'The moon is my favourite.'], sleep: ['Goodnight, moon.'] },
};

LINES.alexander = {
  hello: ['Clementine! Race you to the drawbridge!', 'I’m getting stronger. Yesterday I needed both hands for this sword.',
    'When I’m king, I’ll ride out in front. Even if I’m a bit scared.', 'If there’s a war, we’ll defend the pass together.',
    'My kingdom’s just over the hills. I’m here to visit Clementine.'],
  chat: ['Shall we stand guard together?', 'Can you see the pass from here?'],
  greet: ['Good day! Shall we explore?'], reply: ['I’d like that!'], sleepy: ['Five more minutes, please.'],
  go: ['I’ll lead the way!', 'Right behind you!'], here: ['Already here!'],
  compliment: ['You look ready for the royal ball!'],
  verb: { tea: ['One for me and one for Clementine.'], look: ['There’s the drawbridge!'], dance: ['One, two, turn!'],
    sleep: ['Goodnight, Bramblemoon.'], read: ['A map of the pass!'], eat: ['May I have another?'] },
};

const PAIRS = {
  'alexander>clementine': ['Clementine! Race you to the drawbridge!', 'Ready, steady, go!'],
  'clementine>alexander': ['Alexander! Did you bring your wooden sword?', 'Yes! Shall we guard the pass?'],
  // the second tier and the castle (version 38)
  'mum>nocturna': ['Nocturna, love, you have flour on your horns.', 'Mwa-ha... oh. Do I?'],
  'nocturna>mum': ['Your bread smells divine, Mum.', 'Thank you, dear. Hands off till it cools.'],
  'mum>julia': ['Your Majesty! Can I fetch you a cup of tea?', 'You are a treasure, Mum.'],
  'julia>mum': ['Mum, darling, your soup is legendary.', 'Oh, go on, Your Majesty.'],
  'girl>clementine': ['Clementine! Wanna be explorers?', 'Yes! Princess explorers!'],
  'clementine>girl': ['Want to see my spooky dance?', 'Yes! Do the twirly bit!'],
  'girl>mochi': ['Mochi! Can I pat you?', 'Mmm. Yes. Gently.'],
  'stableboy>stardust': ['Morning, Stardust. Apple?', 'Neigh! Yes, please!'],
  'stardust>stableboy': ['Brush my mane, please!', 'Okay. Hold still.'],
  'stableboy>mochi': ['Hello, Mochi. Want some hay?', 'Mmm. Hay. Yes.'],
  'moth>nocturna': ['Nocturna, show me the moon spell again.', 'Patience, little moth. Watch closely.'],
  'nocturna>moth': ['Moth, darling! Stand up straight. Witches never slouch.', 'I was not slouching. I was thinking.'],
  'moth>clementine': ['Clementine. Your spooky gown is... acceptable.', 'Thanks, Moth! You can borrow it!'],
  'clementine>moth': ['Moth! Can I wear your hat?', 'No. Maybe. No.'],
  'julia>clementine': ['Clementine, sweetie! Twirl for me!', 'Watch, Mommy! Twirl!'],
  'clementine>julia': ['Mommy! Look at my dress!', 'Gorgeous, sweetie. Just like me.'],
  'julia>nocturna': ['Nocturna. Love the horns.', 'And I adore the rainbow dress, darling.'],
  'nocturna>julia': ['Julia! Such drama. I approve.', 'Drama is my middle name, darling.'],
  'julia>isla': ['Tindra, darling, that tiara is perfect.', 'Thank you, Julia!'],
  'isla>julia': ['Julia! Will you sit with me?', 'Of course, darling. Scoot over.'],
  'julia>mochi': ['Mochi, sweetie, are you napping again?', 'Mmm. Yes.'],
  'mochi>julia': ['Hello, fancy lady.', 'Hello, Mochi. Love the hat.'],
  'julia>iris': ['Iris, a rainbow for me? How thoughtful.', 'A red one! Just for you!'],
  'iris>julia': ['Julia! Your dress is so sparkly!', 'I know, sweetie. I know.'],
  'stardust>julia': ['Julia! Want to see me prance?', 'Dazzle me, Stardust.'],
  'julia>stardust': ['Stardust, darling, your mane is divine.', 'Neigh! Thank you!'],
  'clementine>nocturna': ['Nocturna! Teach me a spell!', 'Very well, little one. Wiggle your fingers...'],
  'nocturna>clementine': ['Ah, my spooky apprentice!', "Mwa-ha-ha! That's me!"],
  'mochi>clementine': ['Clementine. Like my hat.', 'Hee hee! We match, Mochi!'],
  'clementine>mochi': ['Mochi! Can I wear your hat?', 'Mmm... no.'],
  'clementine>stardust': ['Stardust! Can I ride you?', 'Neigh! Hop on!'],
  'stardust>clementine': ['Clementine! Race you!', "You're on!"],
  'clementine>isla': ['Tindra! Let us have a princess party!', 'Oh yes! With snow cake!'],
  'isla>clementine': ['Clementine! I love your gown!', 'Thanks! I have four!'],
  'iris>clementine': ['Clementine! Sparkle hug!', 'Sparkle hug!'],
  'clementine>iris': ['Iris! Can I have wings too?', 'Maybe! Sparkle wishes!'],
  'isla>nocturna': ['Nocturna! Will you make stars with me?', 'Only the most dramatic stars, darling.'],
  'nocturna>isla': ['Ah, the little snow princess.', 'Hello, Nocturna! I like your horns.'],
  'nocturna>mochi': ['What is that on your head?', 'A clementine. It is my hat.'],
  'mochi>nocturna': ['Hello, spooky lady.', 'Hmph. Hello, Mochi. Nice hat.'],
  'stardust>mochi': ['Mochi! Race you!', 'Mmm... you win.'],
  'mochi>stardust': ['Hello, Stardust.', 'Neigh! Hi, Mochi! Want a carrot?'],
  'iris>isla': ['Princess! I made you a rainbow!', "Oh, Iris, it's beautiful!"],
  'isla>iris': ["Iris! You're sparkling!", "I'm always sparkling! Sparkle sparkle!"],
  'iris>nocturna': ['Nocturna, can I stir the cauldron?', 'Carefully, little one. It bubbles.'],
  'nocturna>iris': ['Tiny rainbow! Come and see the stars.', 'Ooh! Yes please!'],
  'isla>mochi': ['Mochi, are you on my rug again?', '...Yes.'],
  'mochi>isla': ['Hello, princess.', 'Hello, Mochi! Cozy as always.'],
  'stardust>isla': ['Princess! Want a ride?', 'Maybe tomorrow, Stardust!'],
  'isla>stardust': ['Stardust! Your mane is so shiny!', 'Thank you! I brushed it myself!'],
  'iris>stardust': ['Can I braid your mane?', 'Yes please! Rainbow braids!'],
  'stardust>iris': ['Iris! Fly with me!', "Whee! Let's go!"],
  'nocturna>stardust': ['Your horn is almost as shiny as mine.', 'Neigh! Thank you, Nocturna!'],
  'stardust>nocturna': ['Nocturna! Do some magic!', 'Very well. Behold... sparkles!'],
  'iris>mochi': ['Mochi! Can I sit on your head?', 'Mmm. Okay. Next to the clementine.'],
  'mochi>iris': ['Hello, tiny friend.', 'Hi hi, Mochi!'],
};
// (version 147) more little conversations among Sam's own cast, so the same two friends meeting don't always say the
// same thing: greet() picks one of these or the pair's line above. Same keys as PAIRS: who speaks first > who answers.
const MORE_PAIRS = {
  'clementine>julia': [['Mommy, can I be queen for a day?', 'Only if I can be the princess, sweetie.'], ['Mommy! I found a spooky spider!', 'Lovely, darling. Keep it far away from Mommy.'], ['Mommy, will you brush my hair?', 'Of course, sweetie. One hundred strokes, like a real queen.']],
  'julia>clementine': [['Sweetie, who is the most fabulous princess in the kingdom?', 'Me! Because I am the boss!'], ['Darling, did you eat all the cake again?', 'No! It was Mochi. Probably.'], ['Clementine, sweetie, give Mommy a big hug.', 'The biggest hug in Bramblemoon!']],
  'clementine>mochi': [['Mochi! Want to play hide and seek?', 'Mmm. I will hide here. Lying down.'], ['Mochi, are you a dragon today?', 'Not yet. After snack.'], ['Mochi, I love you!', 'Mmm. Love you too. Do you have a snack?']],
  'mochi>clementine': [['Clementine. Bath time?', 'No bath! I am the boss of baths!'], ['Clementine. You are my best friend.', 'And you are my best capybara!']],
  'clementine>moth': [['Moth, can I help you make a potion?', 'Fine. Do not touch the purple one.'], ['Moth! Do you want to be my spooky best friend?', 'I do not have best friends. ...Maybe one.']],
  'moth>clementine': [['Princess. You have cake on your crown.', 'That is a decoration!'], ['Clementine. Want to see something spooky?', 'Yes! Yes! Show me!']],
  'clementine>mum': [['Mum, can I have a cookie?', 'Just one, love. Well. Maybe two.'], ['Mum, your inn smells like cake!', 'That is because there is cake, love!']],
  'mum>clementine': [['Hello, my little princess! Hungry?', 'Always! I am the boss of eating!'], ['Clementine, love, you have mud on your gown.', 'It is a spooky gown. Mud is spooky.']],
  'clementine>girl': [['Let us go on an adventure!', 'Yes! Where to? Everywhere!'], ['Want to be in my royal club?', 'Yes! Can the password be cupcake?']],
  'girl>clementine': [['Race you to the well!', 'I am faster! Because I am the boss!'], ['Can I try on your crown?', 'Only for one minute. Okay, two.']],
  'clementine>stableboy': [['Can I ride a pony, please?', 'Um. Okay. Hold on tight, Princess.'], ['What is your pony called?', 'Clover. She likes apples. And you.']],
  'stableboy>clementine': [['Princess. The ponies say hello.', 'Hello, ponies! I am the boss of ponies!'], ['Um. Do you want to brush a pony?', 'Yes! The fluffiest one!']],
  'julia>mochi': [['Mochi, darling, that hat is so last season.', 'Mmm. It is a clementine. It is always in season.']],
  'mochi>julia': [['Fancy lady. Do you have a snack?', 'For you, Mochi? Always, sweetie.']],
  'julia>mum': [['Mum, darling, you must teach me to bake.', 'Of course, Your Majesty. Roll up those sparkly sleeves!']],
  'mum>julia': [['Your Majesty, the inn is full for the ball tonight!', 'Fabulous, darling. Save me the best table.']],
  'mum>girl': [['Did you wash your hands, love?', 'Yes! Well. One of them.'], ['Come here, sweetheart. Let me fix your hair.', 'Mum! I am too busy exploring!']],
  'girl>mum': [['Mum! Can I stay up late tonight?', 'Just this once, love. It is a special night.'], ['Mum, I found a frog!', 'Lovely, dear. Not in the kitchen, please.']],
  'girl>stableboy': [['Can I feed the ponies?', 'Okay. Flat hand. Like this.'], ['Are you shy?', 'Um. A little. Not with ponies.']],
  'stableboy>girl': [['Want to see the new foal?', 'Yes! Yes! Is it tiny?']],
  'moth>girl': [['You. Small one. Want to see a trick?', 'Yes! Do magic, Moth!']],
  'girl>moth': [['Moth, are you a real witch?', 'Obviously. Do not tell anyone.']],
  'moth>mum': [['Mum. Your pie is... adequate.', 'Thank you, Moth. Have another slice, love.']],
  'mum>moth': [['Moth, love, have you eaten today?', 'Witches do not need to eat. ...Is that pie?']],
  'mochi>mum': [['Mum. Snack, please.', 'Here you are, Mochi. A carrot, just for you.']],
  'mum>mochi': [['Mochi! Out of the bread basket!', 'Mmm. It is warm in here.']],
  'mochi>girl': [['Small friend. Pat my head.', 'You are so soft, Mochi!']],
  'stableboy>julia': [['Your Majesty. Um. Your carriage is ready.', 'Thank you, darling. You are such a sweetie.']],
  'julia>stableboy': [['Darling boy, is my pony brushed?', 'Yes, Your Majesty. Twice.']],
};
// anyone may say these about a friend who is asleep
const SLEEPING_LINES = ['Shh... {name} is sleeping.', 'Night night, {name}.', 'Sweet dreams, {name}.'];
const PORTRAIT_LINES = {
  mum: ["That's me! Not bad for an innkeeper.", 'Oh, they caught my good side.'],
  girl: ['Is that really me? I look like an explorer!', "That's me! I'm famous!"],
  stableboy: ['Is that... me? Wow.', 'I should have combed my hair.'],
  moth: ['Hmph. They got the hat right.', 'A portrait. How... nice.'],
  isla: ["That's me! Princess Tindra!", "My portrait! Isn't it pretty?"],
  nocturna: ['Ah. My most dramatic side.', 'Nocturna, the Night Witch. Mwa-ha-ha!'],
  mochi: ['That is me. And my clementine.', 'Mochi. Very handsome.'],
  stardust: ["That's me! Stardust! Neigh!", 'Look how shiny my horn is!'],
  iris: ["That's me! Iris!", "I'm in a painting! Sparkle!"],
};
// the dungeon: what each friend says on arriving, and its two residents, Boo the ghost and Mr. Bones the skeleton
const DUNGEON_LINES = {
  speakers: { ghost: 'ghost', ghostHi: 'ghost', bones: 'bones', bonesDoor: 'bones' },
  arrive: {
    isla: ["Ooh, it's chilly down here. Just how I like it!", 'Hello, Boo! Would you like a snowflake?'],
    nocturna: ['Ah, the dungeon. Delightfully gloomy.', 'Mwa-ha-ha! The echo down here is perfect!'],
    mochi: ['Mmm. Dark and quiet. Good for napping.', 'Hello, Mr. Bones. Snack?'],
    stardust: ['My horn is a night light! Neigh!', "It's spooky! But I'm brave!"],
    iris: ["I'll make a rainbow so it's not so dark!", 'Hee hee! A ghost! Hi, Boo!'],
    julia: ['A dungeon? Darling, it needs cushions.', 'Mr. Bones, sit up straight. The queen is here.'],
    clementine: ['My favorite place! The spooky dungeon!', 'Boo! Did I scare you?'],
  },
  ghost: ['Boo! Hee hee! Did I scare you?', "I'm Boo, the friendliest ghost in Bramblemoon!", 'Whooo wants to play hide and seek?', 'Oooh, visitors! I love visitors!', "I'm not spooky. I'm just a little bit see-through.", "Hee hee! You can't catch me!"],
  ghostHi: ['Oooh, hello, {name}!', 'Boo! Hee hee! Hi, {name}!'],
  bones: ["Hello there! Don't mind me, I'm just hanging out.", "I'm Mr. Bones! I have a funny bone. Actually, I have all of them!", "Rattle, rattle! That's how skeletons dance!", 'Nobody locked me in. I just like it here. It is cozy!', "Brrr. I'm chilly to the bone!"],
  bonesDoor: ["Oh, thank you! But I'll stay. I like my little room."],
  narrator: ['Down, down, down to the dungeon!', 'Shh... we are in the dungeon now.'],
};
// the Secret Tower: what each friend says on arriving, the Magic Mirror, and the storyteller
const NEST_LINES = {
  speakers: { mirror: 'mirror', mirrorHi: 'mirror' },
  arrive: {
    isla: ["Clementine's secret tower! It's so cozy!", 'Ooh, a rocking horse! Can I have a turn?'],
    nocturna: ['Bats and pink cushions. Darling, I approve.', 'A secret tower. How deliciously mysterious.'],
    mochi: ['Mmm. Soft basket. Nap time.', 'Up all those stairs. Mmm. Worth it.'],
    stardust: ['A rocking horse! Is that my cousin?', 'Neigh! A secret room! I love secrets!'],
    iris: ['Sparkly secret tower! Hee hee!', 'Look at all the fairy lights!'],
    julia: ['Clementine, sweetie, your room is fabulous.', 'Oh, a magic mirror. Hello, gorgeous.'],
    clementine: ["My secret tower! Shh, don't tell anyone!", 'Welcome to my tower! Say hi to the magic mirror!'],
  },
  mirror: [
    "Mirror, mirror, on the wall. Who's the kindest of them all? You are!",
    'I see a princess with a spooky side. Hee hee!',
    'Ooh! Who is that? Hello, beautiful!',
    'Did you share today? Sharing makes my glass sparkle!',
    "Boo! Just kidding. I'm a very friendly mirror.",
    'I can see the whole kingdom from here. Everyone is playing nicely!',
  ],
  mirrorHi: ['Ooh, hello, {name}! You look lovely today!', 'Welcome, {name}! Mind the bats. They are only pretend.'],
  dollhouse: ['A tiny castle! Just like ours!', 'Look! A little castle inside the big castle!'],
  narrator: ['Up, up, up to the Secret Tower!', "Shh... this is Clementine's Secret Tower."],
};
// kindness Moments: little situations where Clementine picks what happens. Every line is [who, text]; the friends
// say the lesson themselves, and the storyteller only sets the scene and reads the choices
const MOMENT_LINES = {
  common: {
    ask: ['narrator', 'What should they do?'],
    sorry: ['narrator', 'Say sorry.'],
    nothing: ['narrator', 'Do nothing.'],
    full: ['narrator', 'The Kindness Jar is full! Hooray!'],
    sign: ['narrator', 'Bramblemoon Castle!'],   // the sign by the bridge
  },
  cupcake: {
    intro: ['narrator', 'Oh! There is only one cupcake left. Mochi and Stardust both want it!'],
    mochiWant: ['mochi', 'Mmm. The last cupcake?'],
    stardustWant: ['stardust', 'Ooh! I want the last cupcake!'],
    share: ['narrator', 'Cut it in half and share it.'],
    give: ['narrator', 'Mochi gives it to Stardust.'],
    keep: ['narrator', 'Mochi keeps it all.'],
    mochiShare: ['mochi', 'Half for you, half for me. Mmm. Perfect.'],
    stardustLesson: ['stardust', 'Sharing makes cake taste even better!'],
    mochiGive: ['mochi', 'Here, Stardust. You have it.'],
    stardustThanks: ['stardust', "Thank you, Mochi! You're so kind!"],
    mochiKeep: ['mochi', 'Mmm. All mine. Munch munch.'],
    stardustSad: ['stardust', 'Oh... I wanted some too.'],
    mochiNotice: ['mochi', 'Mmm... Stardust looks sad.'],
    repair: ['narrator', 'How could Mochi make it better?'],
    mochiSorry: ['mochi', 'Sorry, Stardust. The next cupcake is all yours.'],
    stardustForgive: ['stardust', 'Thank you, Mochi. Friends again!'],
    stardustLeave: ['stardust', "I think I'll go to the stable."],
    mochiLesson: ['mochi', 'Mmm. Cake is not so nice when your friend is sad.'],
  },
  invite: {   // including others: a friend Clementine didn't invite to her tea party feels left out
    ask: ['narrator', 'Someone feels left out. What should Clementine do?'],
    yes: ['narrator', 'Invite them too.'],
    no: ['narrator', 'Not this time.'],
    clemInvite: ['clementine', "Come and join us! There's room for everyone!"],
    clemLesson: ['clementine', 'Hmm. Maybe my party would be nicer with everyone.'],
    left_isla: ['isla', "Oh... I wasn't invited to the tea party."],
    left_nocturna: ['nocturna', 'Hmph. Nobody invited me to the tea party.'],
    left_mochi: ['mochi', 'Mmm... no tea party for Mochi?'],
    left_stardust: ['stardust', "Aww. I wasn't invited to the tea party."],
    left_iris: ['iris', 'Oh... I wanted to come to the tea party too.'],
    left_julia: ['julia', "A tea party, and the queen wasn't invited? Darling!"],
    yay_isla: ['isla', 'Yay! Thank you, Clementine!'],
    yay_nocturna: ['nocturna', 'How kind. I shall bring my very best manners.'],
    yay_mochi: ['mochi', 'Mmm. Thank you. Is there cake?'],
    yay_stardust: ['stardust', 'Neigh! Thank you, Clementine!'],
    yay_iris: ['iris', 'Yay yay yay! Thank you!'],
    yay_julia: ['julia', 'Thank you, sweetie. How thoughtful.'],
    sad_isla: ['isla', 'Okay... maybe next time.'],
    sad_nocturna: ['nocturna', 'Very well. I shall have tea with my bats.'],
    sad_mochi: ['mochi', 'Mmm. Okay. Maybe next time.'],
    sad_stardust: ['stardust', 'Okay... maybe next time.'],
    sad_iris: ['iris', 'Okay... maybe next time.'],
    sad_julia: ['julia', 'Well. Maybe next time, sweetie.'],
  },
  wardrobe: {   // not a lesson: Clementine picks a dress at her wardrobe in the Secret Tower
    ask: ['clementine', 'Which dress should I wear?'],
    g0: ['narrator', 'The sunrise gown.'],
    g1: ['narrator', 'The rose gown.'],
    g2: ['narrator', 'The starry gown.'],
    g3: ['narrator', 'The spooky gown.'],
    tada: ['clementine', 'Ta-da! Do you like my dress?'],
    mirror: ['mirror', 'Ooh! Simply stunning, princess!'],
    who: ['narrator', 'Who is dressing up?'],
    whoClem: ['narrator', 'Princess Clementine.'],
    whoJulia: ['narrator', 'Queen Julia.'],
    askJulia: ['julia', 'Which dress shall I borrow, sweetie?'],
    g4: ['narrator', 'The rainbow gown.'],
    g5: ['narrator', 'The sea-queen gown.'],
    askJuliaOwn: ['julia', 'Which gown shall I wear today, sweetie?'],
    g6: ['narrator', 'The queen-bee gown.'],
    g7: ['narrator', 'The sunset-rose gown.'],
    g8: ['narrator', 'The starlight ball gown.'],
    g9: ['narrator', 'The pop-star dress.'],
    g10: ['narrator', 'The riding clothes.'],
    g11: ['narrator', 'The cosy nightgown.'],
    askHairJulia: ['julia', 'And my hair, darling? What colour today?'],
    hair_black: ['narrator', 'Glossy black.'],
    askHair: ['clementine', 'And what colour should my hair be?'],
    hair_brown: ['narrator', 'Her own chestnut brown.'],
    hair_gold: ['narrator', 'Sunshine gold.'],
    hair_ginger: ['narrator', 'Fox ginger.'],
    hair_pink: ['narrator', 'Bubblegum pink.'],
    hair_blue: ['narrator', 'Mermaid blue.'],
    hair_lilac: ['narrator', 'Lilac.'],
    hair_rainbow: ['narrator', 'Rainbow!'],
    askThings: ['clementine', 'Ooh! And something special to wear?'],
    askMore: ['clementine', 'Anything else?'],
    acc_wand: ['narrator', 'A star wand.'],
    acc_wings: ['narrator', 'Fairy wings.'],
    acc_pearls: ['narrator', 'A pearl necklace.'],
    acc_bow: ['narrator', 'A big pink bow.'],
    acc_purse: ['narrator', 'A heart purse.'],
    acc_done: ['narrator', 'All done!'],
    tadaJulia: ['julia', 'Ta-da! Fabulous, darling.'],
    clemMommy: ['clementine', 'Mommy, you look so pretty!'],
    mirrorJulia: ['mirror', 'Ooh! Simply stunning, your majesty!'],
  },
  throne: {
    intro: ['narrator', 'Clementine wants a turn on the throne, but Tindra is sitting on it.'],
    clemWant: ['clementine', 'I want to sit on the throne too!'],
    islaHere: ['isla', "But I'm sitting here!"],
    turns: ['narrator', 'Take turns.'],
    together: ['narrator', 'Sit together.'],
    mine: ['narrator', "Shout, it's mine!"],
    islaTurn: ['isla', 'Okay! You can have a turn, Clementine.'],
    clemThanks: ['clementine', 'Thank you, Tindra! The next turn is yours!'],
    islaLesson: ['isla', 'Taking turns is fair. And fun!'],
    islaScoot: ['isla', "Scoot over! There's room for two!"],
    clemTogether: ['clementine', 'Best friends on the throne!'],
    islaLesson2: ['isla', 'Sharing the throne is twice as fun!'],
    clemMine: ['clementine', "It's mine! Get off!"],
    islaSad: ['isla', "Oh... that wasn't very nice."],
    repair: ['narrator', 'How could Clementine make it better?'],
    clemSorry: ['clementine', "I'm sorry, Tindra. Let's take turns."],
    islaForgive: ['isla', "That's okay. Thank you for saying sorry."],
    islaLeave: ['isla', "I think I'll go to my room."],
    clemLesson: ['clementine', "Hmm. It's not as fun on my own."],
  },
};
// the tea party: the storyteller calls everyone and says goodbye, the host welcomes everyone, the host raises a toast
const TEA_LINES = {
  host: {   // Clementine is in charge: she picks who to invite, then calls them
    ask: 'Who should I invite to my tea party?',
    all: 'Tea party time! Everybody come to the meadow!',
    some: 'Tea party time! Come to the meadow, friends!',
  },
  end: ['The tea party is over. Thank you for coming!', 'All done! Time to tidy up the tea party.'],
  welcome: {
    clementine: ['Welcome to my tea party! Everybody sit down!', 'Tea time! I will pour!'],
    julia: ['Welcome, darlings. Tea is served.'],
    isla: ['Welcome to the tea party, everyone!'],
    nocturna: ['Welcome to a most splendid tea party. Mwa-ha-ha!'],
  },
  cheers: {
    alexander: ['To friends on both sides of the hills!'],
    clementine: ['Cheers, everybody! Clink!', 'Cups up! Cheers!'],
    julia: ['To the most fabulous castle in the world. Cheers!'],
    isla: ['Cheers! Clink clink!'],
    nocturna: ['To moonlight and midnight snacks. Cheers!'],
    mochi: ['Mmm. Cheers.'],
    stardust: ['Neigh! Cheers!'],
    iris: ['Clinky clink! Cheers!'],
  },
};
const NARRATION = [
  ['Good morning, Bramblemoon!', 'The sun is up. Good morning, castle!'],
  ["It's midday!", "The sun is high. It's midday!"],
  ['Evening is here.', 'The sun is going down. Good evening!'],
  ["It's midnight. Shh... time for sleep.", 'The moon is up. Goodnight, castle.'],
];

// the ballroom (version 27): the storyteller on the first visit, when the grand ball starts and ends, and what each
// friend says on walking in
const BALLROOM_LINES = {
  narrator: ['Welcome to the grand ballroom!', 'Ooh! The ballroom. Shall we dance?'],
  ball: ['The grand ball begins! Everybody dance!', "It's time for the ball! Come one, come all!"],
  over: ['The ball is over. What a lovely dance!'],
  arrive: {
    isla: ['A ball! I shall twirl like a snowflake!', 'May I have this dance?'],
    nocturna: ['A ball. I do love a grand entrance.', 'Watch my cape swirl, darling.'],
    mochi: ['A ball. I will dance... slowly.', 'Is there cake at a ball?'],
    stardust: ['A ball! I can prance in circles!', 'Clip clop! Look at the shiny floor!'],
    iris: ['Sparkly lights! I love the ballroom!', 'I will dance in the air! Hee hee!'],
    julia: ['Now this is a ballroom. Music, please!', 'A queen never misses a ball.'],
    clementine: ['I want to dance with everybody!', 'Look at me twirl!'],
  },
};

// The village (version 31): the storyteller on the first visit, and what each friend says on arriving.
const VILLAGE_LINES = {
  narrator: ['Welcome to the village!', 'Here is the village. Look at all the colourful roofs!'],
  arrive: {
    isla: ['What a sweet little village!', 'Hello, village! I brought snowflakes!'],
    nocturna: ['A village. How charmingly small.', 'Mwa-ha-ha! Do they sell moon cookies here?'],
    mochi: ['Mmm. The inn smells like soup.', 'A village. A good place for a nap.'],
    stardust: ['Clip clop! Cobbles are fun!', 'Is that a stable? Neigh!'],
    iris: ['So many colours! I love it here!', 'Hee hee! Rainbow roofs!'],
    julia: ['Good day, village! Your queen is here.', 'What a lovely market. Is there music?'],
    clementine: ['I want to see everything!', 'Can we go to the inn? Please?'],
    // the second tier (version 39): coming home, or passing through
    mum: ['Back to the village. Busy, busy!', 'Morning, neighbours!'],
    girl: ["Home! Who wants to play?", 'Hee hee! Race you to the well!'],
    stableboy: ["The horses will be waiting.", 'Um. Hello, village.'],
    moth: ['The village. Hm. It is... quaint.', "Nobody look at me. I'm just passing through."],
  },
};

// the kitchen garden and the pony paddock (version 48, castle stage 2): the storyteller on the first visit, and what
// each friend says on arriving
const GARDEN_LINES = {
  narrator: ['Here is the kitchen garden, full of good things growing.', 'The kitchen garden! Look at the giant pumpkins.'],
  arrive: {
    isla: ['Oh! The strawberries are ripe!', 'Sunflowers! They are taller than me!'],
    nocturna: ['A garden. I shall grow a pumpkin for my lantern.', 'Mwa-ha-ha! The scarecrow does not scare me.'],
    mochi: ['Mmm. Cabbages. My favourite.', 'So many carrots. I will just have one. Or five.'],
    stardust: ['Clip clop! Can I have an apple?', 'Neigh! Carrots! Yum yum!'],
    iris: ['Hello, little seedlings! Grow, grow!', 'The bees are my friends! Buzz buzz!'],
    julia: ['What a splendid garden. The roses must be next.', 'Such fine vegetables. Tell the cook!'],
    clementine: ['Can I pick a strawberry? Just one?', 'Hello, Mister Scarecrow!'],
    mum: ['Lovely carrots! I could make a stew.', 'Look at those cabbages. Soup tonight!'],
    girl: ['I bet I can find the biggest pumpkin!', 'Hee hee! The scarecrow has a silly hat!'],
    stableboy: ['A few carrots for the horses. They will not mind.', 'Um. Hello, bees. Please do not sting me.'],
    moth: ['Pumpkins. Good for spells. And pie.', 'Even witches like a garden. A little.'],
  },
};
const PADDOCK_LINES = {
  narrator: ['Here is the pony paddock, where the ponies run and jump.', 'The paddock! Watch out for the jumps.'],
  arrive: {
    isla: ['Can I try a jump? A little one?', 'The sand is all sparkly!'],
    nocturna: ['Jumping? I would rather fly.', 'Mwa-ha-ha! The jumps are no match for me.'],
    mochi: ['Running? No thank you. I will watch.', 'Hay. Soft hay. Nap time.'],
    stardust: ['Clip clop! My favourite place!', 'Watch me jump! Wheee!'],
    iris: ['Fly over the jumps, everyone! Like me!', 'Hee hee! Rainbow jumps!'],
    julia: ['A fine paddock for a royal pony.', 'Shall we have a gymkhana?'],
    clementine: ['Can I ride a pony? Please, please?', 'Stardust! Do a jump!'],
    mum: ['Mind your boots in that sand!', 'Ooh, fresh hay. That smells like summer.'],
    girl: ['I can jump higher than a pony!', 'Race you round the paddock!'],
    stableboy: ['Water, hay, and a good brush. Perfect.', 'Easy now. Nice and steady.'],
    moth: ['The ponies like me. Animals always do.', 'Hm. The jumps are quite small.'],
  },
};

// inside the inn (version 37): the storyteller on the first visit, and what each friend says on coming in
const INN_LINES = {
  narrator: ['Inside the inn, by the crackling fire.', 'Welcome to the inn! Mind the step.'],
  arrive: {
    isla: ["It's so warm and cosy in here!", 'Hello! Is there hot cocoa?'],
    nocturna: ['A crackling fire. How delightfully gloomy.', 'Mwa-ha-ha! A table by the fire, please.'],
    mochi: ['Mmm. Warm fire. Nap time.', 'Soup? I smell soup.'],
    stardust: ['Clip clop! Can unicorns come in?', 'Ooh, it smells like apple pie!'],
    iris: ["Hee hee! It's so snug in here!", "I'll sprinkle some sparkles by the fire!"],
    julia: ['Good evening, everyone! Tea for the queen, please.', 'What a charming little inn.'],
    clementine: ['Can I sit by the fire?', 'Yay, the inn! Is there soup?'],
    // the inn is home for Mum, the girl and the stable boy (version 39)
    mum: ['Home sweet home. Now, where did I put my spoon?', "Right! Who's hungry?"],
    girl: ["I'm home, Mum!", 'Ooh, is the soup ready yet?'],
    stableboy: ['It smells like supper.', "Evening, Mum. I mean, ma'am."],
    moth: ['A seat by the fire. Fine.', "Don't mind me. I'm only here for the soup."],
  },
};

// Moth's hideout (version 40), up in the loft of the old sawmill: the storyteller on the first visit, and what each friend
// says on coming up through the hatch
const HIDEOUT_LINES = {
  narrator: ["Up the ladder, through the hatch: this is Moth's secret hideout.", 'An old sawmill loft, full of cushions and moonlight.'],
  arrive: {
    isla: ['Ooh, a secret hideout! Can I visit every day?', 'It is so cosy up here!'],
    nocturna: ['Moth, darling! You live in a sawmill?', 'Hmm. Draughty. Dramatic. I approve.'],
    mochi: ['Cushions. So many cushions.', 'A cat. Hello, cat.'],
    stardust: ['Clip clop! I climbed a ladder!', 'Look at the view! I can see the castle!'],
    iris: ['Hee hee! Little lights everywhere!', 'I love your curtains, Moth!'],
    julia: ['What a charming little hideaway.', 'Darling, this view is fit for a queen.'],
    clementine: ['A secret hideout! I want one too!', 'Can I pet the kitty?'],
    mum: ['Moth, love, have you been eating your supper?', 'I brought you a pie. Do not tell anyone.'],
    girl: ["Moth's secret place! I knew it!", 'Can I look through the telescope?'],
    stableboy: ['Um. Is it all right if I come in?', 'Your cat likes me, I think.'],
    moth: ['Home. Finally, some quiet.', "Hello, cat. Did you miss me? You didn't."],
  },
};

// what a friend nearby says when Clementine or Julia shows off a new look from the wardrobe (version 47)
const COMPLIMENTS = {
  isla: ['Ooh, so sparkly! You look like a snow queen!', 'That is my favourite one yet!'],
  nocturna: ['Dazzling. Almost as dramatic as me.', 'Mwa-ha-ha! A truly spellbinding outfit.'],
  mochi: ['Mmm. Pretty.', 'Ooh. Shiny.'],
  stardust: ['Neigh! You look magical!', 'So pretty! Can I wear sparkles too?'],
  iris: ['Wow! You look like a rainbow fairy!', 'Twirl again! Twirl again!'],
  julia: ['Gorgeous, sweetie! You are a real princess.', 'Fabulous, darling. Simply fabulous.'],
  clementine: ['Mommy, you look so beautiful!', 'Wow, Mommy! You look like a queen in a storybook!'],
  mum: ['Well, look at you! Pretty as a picture.', 'Oh, my lamb. You look lovely.'],
  girl: ['Whoa! Can I try that on next?', 'You look like a real princess!'],
  stableboy: ['Um. You look really nice.', 'Wow. Even the ponies would stare.'],
  moth: ['Hmm. Not bad. Not bad at all.', 'Very... sparkly. I approve.'],
};
for (const [id, pool] of Object.entries(COMPLIMENTS)) LINES[id].compliment = pool;

// what any friend calls out when the drawbridge goes up with them still outside
for (const L of Object.values(LINES)) L.outside = ['Wait for me!', 'I am still outside!'];

// the Magic Mirror's wishes in the wardrobe (version 49, src/content/wardrobe.js WISHES): what she wishes for, and
// what she says when a wish comes true
const WISH_LINES = {
  ask: {
    sea: 'My wish today: dress like a mermaid queen! The sea-queen gown, or mermaid blue hair.',
    rainbow: 'I wish for a rainbow! The rainbow gown, or rainbow hair.',
    spooky: 'I wish for something spooky! Wear the spooky gown. Boo!',
    party: "Let's have a party! The pop-star dress, or a heart balloon.",
    garden: 'I wish for something from the garden. Wear the flower crown!',
    bedtime: 'Yawn! I wish for bedtime. The cosy nightgown, please.',
    pink: 'I wish for something pink! Pink hair, the big pink bow, or the sunset-rose gown.',
    fairy: 'I wish for a fairy! Fairy wings and a star wand, both together.',
    riding: 'Giddy-up! I wish for riding clothes, for a trip to the paddock.',
    sparkly: 'I wish for extra sparkle! Wear three sparkly things at once.',
    golden: 'I wish for sunshine! Sunshine gold hair, please.',
    queen: 'I wish for a real queen! The starlight ball gown, with the pearl necklace.',
    bees: 'Buzz buzz! I wish for the queen-bee gown.',
    snow: 'I wish for a snowy night! The starry gown, with blue or lilac hair.',
    picnic: 'I wish for a garden party! Carry a lace parasol, or a bouquet of flowers.',
    cuddle: 'I wish for a cuddle! Bring your teddy bear.',
    lantern: 'I wish for an adventure in the caves! Carry a glowing lantern.',
    snowday: 'I wish for a snow day! Wear the snow-queen gown, or hold a snowflake wand.',
    unicorn: 'I wish for a unicorn friend! Wear the unicorn gown, or bring a cuddly unicorn.',
  },
  met: ['Oh, simply perfect! My wish came true. A style star for you!', 'Magnificent! That is exactly my wish. Here is a style star!', 'Ooh, I love it! A shiny style star for you!'],
  tiara: ['Three style stars! You have earned the star tiara. Find it with the sparkles!'],
};

// the lake (version 50): the storyteller on the first visit, and what each friend says on arriving
const LAKE_LINES = {
  narrator: ['Here is the lake, with the swans and the little boathouse.', 'The lake! Look, there is a rowing boat by the jetty.'],
  arrive: {
    isla: ['The water is so still. I could make it ice!', 'Hello, swans! You look like little snow clouds.'],
    nocturna: ['A lake. At night it holds the whole moon.', 'Mwa-ha-ha! The boathouse looks wonderfully creaky.'],
    mochi: ['Water. Lovely, lovely water.', 'A lake. Capybaras love a lake.'],
    stardust: ['Clip clop! Can unicorns swim?', 'Ooh, sparkly water! Neigh!'],
    iris: ['Look, dragonflies! Hello, little cousins!', 'Hee hee! The lily pads are like stepping stones!'],
    julia: ['How lovely. A royal boat trip, perhaps?', 'The swans are almost as graceful as me.'],
    clementine: ['Can we go in the boat? Please?', 'Swans! Hello, swans!'],
    mum: ['A picnic by the lake. Just the thing.', 'Mind you do not fall in, now!'],
    girl: ['I bet I can skip a stone five times!', 'Race you to the end of the jetty!'],
    stableboy: ['The horses like to drink here.', 'Um. I cannot swim. I will stay on the grass.'],
    moth: ['The lake. A good place for thinking.', 'Hm. I think something lives in that boathouse.'],
  },
};

// Clementine's Dream Room, through the Secret Tower's wardrobe (version 52): the storyteller on the first visit, and
// what each friend says on stepping out of the wardrobe
const DREAM_LINES = {
  narrator: ["Through the magic wardrobe, into Clementine's Dream Room!", 'Welcome to the Dream Room, floating on the clouds.'],
  arrive: {
    isla: ['Oh my! A room in the clouds!', 'It is like a snow globe, but pink!'],
    nocturna: ['A room in the sky. I approve.', 'Mwa-ha-ha! Even witches love a wardrobe.'],
    mochi: ['Soft clouds. Perfect for a nap.', 'So many cushions. Mmm.'],
    stardust: ['Clip clop! The floor is sparkly!', 'Neigh! Look at the moon!'],
    iris: ['It is like flying, but inside!', 'Hee hee! Everything is pink and purple!'],
    julia: ['What a magnificent room, my darling.', 'A vanity fit for a queen!'],
    clementine: ['My Dream Room! Come in, come in!', 'This is my favourite place in the whole world!'],
    mum: ['My goodness, a room in the sky!', 'What a lot of dresses!'],
    girl: ['Whoa! Can I try on the jewels?', 'This is the best room ever!'],
    stableboy: ['Um. Is the floor safe? It is very high up.', 'It smells like strawberries in here.'],
    moth: ['A secret room. My favourite kind.', 'Hm. The moon in here is very pretty.'],
  },
};

// the weather (version 56, src/engine/weather.js): the storyteller, when a shower starts and stops, when it snows,
// and at the first shooting star of a night
const WEATHER_LINES = {
  rain: ['Pitter, patter! A little shower.', 'Here comes the rain! Splish, splash!'],
  rainbow: ['The rain has stopped. Look, a rainbow!', 'What a lovely rainbow after the rain!'],
  snow: ['Oh! It is snowing on the castle!', 'Snowflakes are falling. How magical!'],
  star: ['A shooting star! Make a wish!', 'Look up! A shooting star!'],
};

// the treasure hunt (version 57, src/features/treasure.js): the storyteller, when a gem is found, when they all are,
// and a hint for each gem (by its id in src/content/treasures.js)
// styling (version 92): the storyteller when Everyone home is pressed
const STYLE_LINES = { home: ['Home time, everyone! Off you go, back where you belong.', 'Everybody home, all neat and tidy!'] };
// hide and seek (version 91, src/features/hideseek.js), the storyteller ({name} and {room} are filled in)
const HIDE_LINES = {
  start: ['Ready or not! {name} has run off to hide. Can you find them?'],
  hint: ['Try looking in the {room}!'],
  found: ['You found {name}! Well done, super seeker!'],
};
// the seasons (version 90, src/features/seasons.js), the storyteller
const SEASON_LINES = {
  winter: ['It is the winter festival in Bramblemoon! Look at the festival tree in the courtyard, all lit up.', 'Welcome to the winter festival! Have you seen the twinkling tree in the courtyard?'],
};
// Mermaid Lagoon (version 88, src/places/lagoon.js)
const LAGOON_LINES = {
  narrator: ['Splash! Down through the bubbles into Mermaid Lagoon.', 'Welcome to Mermaid Lagoon, where everybody can breathe under the sea.'],
  ship: ['The old pirate ship still has its treasure! Look at it sparkle.', 'Gold and gems, floating up like bubbles!'],
  clam: ['The giant clam shuts with a clap, and opens again to show its pearl.', 'Clap! The clam is shy. But here comes the pearl again.'],
  arrive: {
    isla: ['The water is cool and lovely, like melted snow.', 'Bubbles! They tickle my nose!'],
    nocturna: ['A sunken ship. I wonder if the pirates left any spells behind.', 'Even a witch can breathe down here. How marvellous.'],
    mochi: ['Mochi is swimming! Capybaras are very good swimmers.', 'Mochi could stay in this bath forever.'],
    stardust: ['Seahorses! They are like tiny underwater unicorns!', 'My mane floats like seaweed! Look!'],
    iris: ['The coral is every colour I have ever painted!', 'Fishes in rainbow colours! Hello, fishes!'],
    julia: ['How enchanting. A ballroom under the sea.', 'Look at that pearl. It is fit for a crown.'],
    clementine: ['I can breathe underwater! It is magic!', 'A pirate ship! Is there treasure? There must be treasure!'],
    any: ['Under the sea! How wonderful!', 'Look at all the fishes!'],
  },
};
// the daily present (version 87, src/features/present.js), the storyteller
const PRESENT_LINES = {
  today: ['Somebody has left a present somewhere in Bramblemoon today! Can you find it?', 'I spy, with my little eye, a present hidden somewhere! Have a look round.'],
  opened: ['A present! And inside, a sparkling style star, just for you!', 'Hooray, you found today\'s present! Come back tomorrow for another.', 'Ooh, confetti! And a style star! What a lovely surprise.'],
};
// the ice palace's throne room (version 78, src/places/icehall.js)
const ICEHALL_LINES = {
  narrator: ['Through the doors of the ice palace, into Princess Tindra\'s throne room!', 'Welcome to the throne room of the Ice Kingdom. Mind the slippery floor!'],
  fountain: ['The frozen fountain thaws, just for a moment!', 'Splish, sparkle, splash! And now it freezes again.'],
  globe: ['Shake, shake, shake! Watch the snow swirl round the little palace.', 'Look closely. There is a tiny Ice Kingdom inside the snow globe!'],
  arrive: {
    isla: ['Welcome to my palace, everyone! Make yourselves at home.', 'My throne room! Is it not the most sparkly room you ever saw?'],
    nocturna: ['Ooh, an icicle chandelier. Very elegant, Tindra.', 'It is lovely, but could we have a fire? Just a little one?'],
    mochi: ['Mochi\'s feet are slipping. Wheee.', 'Mochi likes the fur rug. Mochi may stay here.'],
    stardust: ['Everything sparkles like my horn!', 'Can I slide across the floor? Please?'],
    iris: ['The light through the frosty windows makes rainbows!', 'Tindra, your palace is beautiful!'],
    julia: ['A splendid throne room, my dear. Fit for a queen.', 'Such elegant pillars. We must have a ball here.'],
    clementine: ['A snow globe! Can I shake it? Can I?', 'Tindra, can I sit on your throne? Just for a minute?'],
    any: ['What a sparkly palace!', 'It is so cold and so beautiful in here.'],
  },
};
// the Caves and Mines (version 68, src/places/caves.js)
const CAVE_LINES = {
  narrator: ['Down into the Caves and Mines, where the crystals glow!', 'Welcome to the great cavern under the hills.'],
  cart: ['All aboard the mine cart! Clickety clack!', 'Round and round the railway goes the cart full of gems!', 'Hold on to your hats! Here goes the mine cart!'],
  arrive: {
    isla: ['The crystals sparkle just like ice!', 'It is cool and quiet down here. I like it.'],
    nocturna: ['A cave of crystals! My potions will be magnificent.', 'Glowing fish! How wonderfully spooky.'],
    mochi: ['Mochi went underground. Mochi is an explorer now.', 'Is that mole wearing a hat? Mochi wants a hat like that. Oh wait.'],
    stardust: ['The gems are every colour of the rainbow!', 'My horn is glowing in the dark! Look!'],
    iris: ['Even underground there are rainbows!', 'I could paint with these crystal colours forever.'],
    julia: ['A mine full of jewels! The royal treasury would approve.', 'Mind your step, my dears. The rails are slippery.'],
    clementine: ['A mine cart! Can I ride it? Please, please, please!', 'It is a bit spooky down here. I love it!'],
    mum: ['Mind your heads, everyone!', 'My grandad used to work in a mine like this.'],
    girl: ['Gems! Can I take one home? Just a little one?', 'Look, the fish glow! Like little lanterns!'],
    stableboy: ['The ponies used to pull the carts, long ago.', 'Listen to that echo! Hello! Hello!'],
    moth: ['I come here to think. The crystals hum to you.', 'Watch the walls. The gems sparkle when nobody is looking.'],
  },
};
// the Ice Kingdom (version 67, src/places/ice.js)
const ICE_LINES = {
  narrator: ['Up through the frosty arch, into the Ice Kingdom!', 'Welcome to the Ice Kingdom, where it snows all year round.'],
  snowman: ['The snowman says: brrr, lovely weather!', 'Hats off to you! The snowman likes a bit of fun.', 'Who built this snowman? It has a very fine nose.'],
  arrive: {
    isla: ['Home! My beautiful Ice Kingdom. Welcome, everyone!', 'Snow, snow, lovely snow! Who wants to go skating?'],
    nocturna: ['Brrr. A witch needs a warmer cloak for this.', 'The northern lights are the best magic of all.'],
    mochi: ['Mochi has cold toes. Mochi needs a scarf.', 'Penguins! Mochi wants to waddle too.'],
    stardust: ['Snowflakes on my mane! I feel like a snow unicorn!', 'Let us gallop through the snow!'],
    iris: ['Frost fairies have been painting everything silver!', 'My wings are frosty! It tickles!'],
    julia: ['What a magnificent palace. Tindra, it is splendid!', 'Wrap up warm, my dears. Shall we skate?'],
    clementine: ['A frozen pond! Teach me to skate, Tindra, please!', 'Snowmen! Let us build one with a crown!'],
    mum: ['Goodness, I should have brought my woolly hat.', 'What a lovely spot for a cup of hot cocoa.'],
    girl: ['Snow! Real snow! Snowball fight!', 'Look at the little penguins in their scarves!'],
    stableboy: ['I hope the ponies have their winter coats on.', 'That ice is slippery. Careful, everyone!'],
    moth: ['Everything is so quiet in the snow.', 'Wait for the northern lights. They are worth the cold.'],
  },
};
// Unicorn Island (version 66, src/places/island.js)
const ISLAND_LINES = {
  narrator: ['Up the rainbow and down again, to Unicorn Island!', 'Welcome to Unicorn Island, where the unicorns play.'],
  tune: ['You played the crystal song! Look, rainbows everywhere!', 'Do, re, mi, fa, so, la! The crystals sang, and the island is full of rainbows!'],
  arrive: {
    isla: ['A whole island of unicorns! It is like a dream.', 'The sea sparkles like ice in the sun.'],
    nocturna: ['Crystals! These would make wonderful potions.', 'Even a witch has to admit: this is rather lovely.'],
    mochi: ['Mochi came down a rainbow. Mochi is very brave.', 'Mochi likes the sand. Warm toes.'],
    stardust: ['My cousins! Hello, hello! I have missed you so!', 'Home sweet home! Come and meet my family!'],
    iris: ['A rainbow road! This is my favourite way to travel!', 'Look at all the colours! I want to paint every one.'],
    julia: ['Unicorn Island! What an honour to visit, my dears.', 'Listen, the crystals are singing.'],
    clementine: ['Baby unicorns! Can I give them a cuddle?', 'I slid down a rainbow! Can we do it again?'],
    mum: ['Well! I never thought I would see a real unicorn.', 'What a sight. Wait till I tell the village.'],
    girl: ['Unicorns! Real ones! Can I ride one?', 'Pink sand! I want to build a sandcastle!'],
    stableboy: ['Those are the finest horses I have ever seen.', 'Hello, little foal. Steady now.'],
    moth: ['The crystals hum. Can you hear them?', 'Unicorn Island. I read about this in a book.'],
  },
};
// Bramblemoon Forest (version 65, src/places/forest.js)
// birthdays (version 115, src/features/birthday.js): Sam's own cast, in their own voices
const BIRTHDAY_LINES = {
  announce: {
    clementine: 'It is Princess Clementine\'s birthday today! There is a cake in the Great Hall.',
    julia: 'It is Queen Julia\'s birthday today! There is a cake in the Great Hall.',
    mochi: 'It is Mochi\'s birthday today! There is a cake in the Great Hall.',
    moth: 'It is Moth\'s birthday today! There is a cake in the Great Hall.',
    mum: 'It is Mum\'s birthday today! There is a cake in the Great Hall.',
    girl: 'It is the village girl\'s birthday today! There is a cake in the Great Hall.',
    stableboy: 'It is the stable boy\'s birthday today! There is a cake in the Great Hall.',
  },
  me: {
    clementine: ['It is MY birthday! I am the birthday boss!', 'Cake! It is my cake, silly!'],
    julia: ['My birthday, darling! Everyone, sing!', 'Another year more fabulous, sweetie.'],
    mochi: ['Mmm. Birthday. Cake.', 'Mochi is one year older. Mmm.'],
    moth: ['It is my birthday. Do not sing. Fine. Sing a little.', 'I am not excited. You did not see me jump.'],
    mum: ['Oh, you remembered! Thank you, love.', 'Cake for everyone, my treat!'],
    girl: ['It is my birthday! I am so big now!', 'Can I have the first slice? Please please?'],
    stableboy: ['It is my birthday! The ponies gave me a carrot.', 'Cake! Even better than carrots.'],
  },
  cake: ['Make a wish and blow out the candles! Hip hip hooray!'],
};

// Moth's potions (version 109, Moth's since version 111; src/features/potions.js): finding ingredients and brewing them in the Witch's Tower
const POTION_LINES = {
  found: {   // the storyteller, when an ingredient is picked up (by id)
    mushroom: 'A glowing mushroom! Into the satchel it goes.',
    frost: 'A frost crystal, cold and sparkly. Into the satchel!',
    pearl: 'A shining pearl from the bottom of the sea!',
    rainbow: 'A rainbow drop from the waterfall! It tickles.',
    honey: 'A little pot of honey from the bees. Thank you, bees!',
    apple: 'A golden apple from the orchard!',
    star: 'A pinch of star dust from the Dream Room. It twinkles!',
  },
  where: {   // the storyteller's hint when the satchel is tapped (by id)
    mushroom: 'Glowing mushrooms grow in Bramblemoon Forest. Bring one to the cauldron in the Witch\'s Tower!',
    frost: 'Frost crystals sparkle in the Ice Kingdom. Bring one to the cauldron in the Witch\'s Tower!',
    pearl: 'Pearls hide in Mermaid Lagoon. Bring one to the cauldron in the Witch\'s Tower!',
    rainbow: 'Rainbow drops fall on Unicorn Island. Bring one to the cauldron in the Witch\'s Tower!',
    honey: 'The bees make honey in the kitchen garden. Bring some to the cauldron in the Witch\'s Tower!',
    apple: 'Golden apples grow in the orchard behind the castle. Bring one to the cauldron in the Witch\'s Tower!',
    star: 'Star dust twinkles in Clementine\'s Dream Room. Bring some to the cauldron in the Witch\'s Tower!',
  },
  first: ['Ooh, that would be good in a potion! Take it up to the cauldron in the Witch\'s Tower.'],
  empty: ['The cauldron is hungry for ingredients! Look for sparkling things around the kingdom.', 'Nothing to brew yet. Find two sparkly ingredients, then come back to the cauldron.'],
  made: {   // the storyteller, when a potion is made (by id)
    snow: 'A Snow Potion! Look outside. It is snowing on the castle!',
    rainbow: 'A Rainbow Potion! Rainbows are popping up all over the castle!',
    starfall: 'A Starfall Potion! Look up, the stars are falling!',
    bloom: 'A Blossom Potion! Flowers are bursting into bloom everywhere!',
    bubbles: 'A Bubble Potion! Bubbles, bubbles, everywhere!',
    glow: 'A Sparkle Potion! All the friends are sparkling!',
    dragon: 'A Dragon Potion! Oh my, Mochi is a dragon!',
  },
  fizzle: ['Fizz, pop, bang! Oh dear, that one just made funny smoke. Try another mix!', 'Phew, what a smell! That mix made a silly puff. Try two different things.'],
  moth: ['Obviously. I knew that would work.', 'Page forty-two. Told you.', 'You did not see me grin. You did not.'],   // (Moth, in her own voice, when a brew works)
  mothFizzle: ['That was on purpose. Mostly.', 'Hm. The book was wrong. Not me.'],
  book: ['Every new potion goes in Moth\'s spell book.'],
  wish: {   // (version 112) each of Sam's cast wishes for something a potion can do, in their own voice
    clementine: { ask: ['I want it to snow. I am the boss, so make it snow. Please!', 'Snow! I need snow for my snow castle. Boss orders!'], thanks: ['Snow! I told you I was the boss!', 'Hooray! Snow castle time, silly!'] },
    julia: { ask: ['Darling, a rainbow would make my day absolutely fabulous.', 'Sweetie, what this castle needs is a rainbow. Trust me.'], thanks: ['A rainbow, darling! Fabulous. Simply fabulous.', 'Now that is how you decorate a castle, sweetie!'] },
    mochi: { ask: ['Mmm. Want to be a dragon.', 'Mochi wishes. Dragon. Please.'], thanks: ['Mmm. Dragon. Good.', 'Rawr. Mmm.'] },
    moth: { ask: ['I need falling stars for page ninety. Do not ask why.', 'Falling stars. For a spell. It is not for wishing on. Obviously.'], thanks: ['Falling stars. Fine. You did not see me smile.', 'Page ninety, done. Thanks. I suppose.'] },
    mum: { ask: ['Some flowers would brighten up the inn, love.', 'Wouldn\'t it be lovely if everything burst into bloom?'], thanks: ['Oh, how lovely! Flowers everywhere!', 'Look at all the blossom! Thank you, love.'] },
    girl: { ask: ['Can we have bubbles? Loads and loads of bubbles?', 'I wish for bubbles! The biggest bubbles ever!'], thanks: ['Bubbles! Look, look, they are everywhere!', 'Best day ever! Bubbles!'] },
    stableboy: { ask: ['I wish the ponies could see everyone sparkle.', 'Could we make everyone sparkle? The ponies would love it.'], thanks: ['Look at everyone sparkle! The ponies love it.', 'Sparkly! Even the ponies are staring.'] },
  },
  recipe: {   // the storyteller's help with a wish: what the potion needs (by potion id)
    snow: 'A Snow Potion needs a frost crystal and a pearl. Brew them in the cauldron in the Witch\'s Tower!',
    rainbow: 'A Rainbow Potion needs a rainbow drop and a pot of honey. Brew them in the cauldron in the Witch\'s Tower!',
    dragon: 'A Dragon Potion needs a golden apple and some star dust. Brew them in the cauldron in the Witch\'s Tower!',
    starfall: 'A Starfall Potion needs star dust and a glowing mushroom. Brew them in the cauldron in the Witch\'s Tower!',
    bloom: 'A Blossom Potion needs a golden apple and a pot of honey. Brew them in the cauldron in the Witch\'s Tower!',
    bubbles: 'A Bubble Potion needs a pearl and a rainbow drop. Brew them in the cauldron in the Witch\'s Tower!',
    glow: 'A Sparkle Potion needs a glowing mushroom and a frost crystal. Brew them in the cauldron in the Witch\'s Tower!',
  },
  granted: ['A wish came true!'],
};

// the Witch's Tower on the crag (version 101, src/places/witchtower.js): Nocturna's room at the top
const TOWER_LINES = {
  narrator: ["Up and up the winding steps, to the Witch's Tower on the crag.", "Welcome to the Witch's Tower, high above the castle, where the cauldron is always bubbling."],
  arrive: {
    isla: ['So many stairs! My crown nearly fell off.', 'You can see my mountains from up here!'],
    nocturna: ['Home sweet tower. The cauldron missed me.', 'Ah, my armchair, my books, my bubbling pot. Perfect.'],
    mochi: ['Mochi climbed all the way up. Mochi needs a snack.', 'The pot smells funny. Mochi will sniff it anyway.'],
    stardust: ['Ooh, the potions are glowing like rainbows!', 'Is that an owl? Hello, sleepy owl!'],
    iris: ['The telescope! Can I look at the stars?', 'Floating candles! How do they do that?'],
    julia: ['What a view, darling. The whole kingdom!', 'Nocturna, your tower is wonderfully mysterious.'],
    clementine: ['A real witch tower! Can I stir the cauldron?', 'I can see my bedroom window from up here!'],
    mum: ['Goodness, what a lot of steps. Lovely books, though.', 'Is that potion safe to sniff? Better not.'],
    girl: ['A crystal ball! Can it show me the future?', 'This is the best tower in the whole world!'],
    stableboy: ['The ponies look tiny from up here!', 'I hope the owl does not mind visitors.'],
    moth: ['Nocturna\'s tower! I love it up here.', 'One day I will have a tower just like this.'],
  },
};
// the witch's crag (version 117): the big rocky hill with the tower on top, which friends climb by its winding path
const CRAG_LINES = {
  narrator: ["Here is the witch's crag. Round and round the path goes, all the way up to the tower.", "The witch's crag! Up the winding path, past the rocks and the pine trees, to the tower at the top."],
  arrive: {
    isla: ['What a climb! I can see the snowy mountains.', 'The rocks are all sparkly with frost.'],
    nocturna: ['My crag. My lovely craggy crag.', 'The bats will be awake soon. Mwa-ha-ha.'],
    mochi: ['Mochi climbed a mountain. Mochi is very brave.', 'So high. Mochi will have a little sit down.'],
    stardust: ['Clip clop, all the way up! Wheee!', 'Look how tiny the castle is!'],
    iris: ['I could fly up, but walking is fun too!', 'The wind up here is lovely for wings.'],
    julia: ['What a view, darling. The whole kingdom!', 'A little puff, but worth every step.'],
    clementine: ['I climbed the whole crag! All by myself!', 'I can see my castle! Hello, castle!'],
    mum: ['Goodness, my legs! What a lovely view, though.', 'Mind the edge, everyone. Hold hands.'],
    girl: ['Race you to the top!', 'I am the queen of the mountain!'],
    stableboy: ['The ponies would never get up here.', 'Um. It is quite high. I will not look down.'],
    moth: ['My favourite place. You can see everything from up here.', 'Up here, nobody bothers you. Except bats.'],
  },
};
const FOREST_LINES = {
  narrator: ['Into Bramblemoon Forest, where the sunbeams dance through the leaves.', 'Welcome to the glade in the middle of Bramblemoon Forest.'],
  fairies: ['Shh! The fairies are dancing in their ring!', 'Round and round the fairy ring! Can you see them twinkle?', 'A fairy ring! Make a wish while they dance.'],
  arrive: {
    isla: ['What a peaceful forest. I can hear the brook singing.', 'Oh, a fairy ring! I wonder if the fairies like snow?'],
    nocturna: ['The forest! Perfect for gathering moonlit mushrooms.', 'Ooh, glowing mushrooms. These would be lovely in a potion.'],
    mochi: ['Mochi likes the forest. So many leaves to sniff.', 'A picnic! Mochi smells a picnic.'],
    stardust: ['Sunbeams! I love it when they sparkle through the trees!', 'Look, a fawn! Hello, little friend!'],
    iris: ['A fairy ring! These are my cousins! Hello, cousins!', 'The forest is full of colours, if you look closely.'],
    julia: ['What a lovely glade. Shall we have a picnic, my dears?', 'Listen to the birds. The forest has its own music.'],
    clementine: ['A toadstool house! I want to knock on the door!', 'The hollow tree has a little door! Who lives in there?'],
    mum: ['Fresh air and sunshine. Just what I needed.', 'I used to pick blackberries here when I was little.'],
    girl: ['The forest! Can we look for the fawn?', 'I love the brook. Let\'s look for frogs!'],
    stableboy: ['The ponies would love this clover.', 'Mind the roots! The old oak has big feet.'],
    moth: ['The forest always feels like home.', 'The glowing mushrooms are my favourite. Wait till it gets dark.'],
  },
};
// the world map (version 64, src/ui/worldmap.js): the storyteller on the places not built yet, by spot id
const MAP_LINES = {
  explorer: ['You have explored every corner of Bramblemoon! What an adventurer. Look in the wardrobe: there is a golden compass, just for you.'],
  soon: {
    forest: ["Bramblemoon Forest! The path into the woods isn't ready yet. One day soon, we'll go exploring under the trees.",
      "Deep in Bramblemoon Forest, they say the trees whisper stories. The path isn't finished yet. Soon!"],
    ice: ["The Ice Kingdom, high in the snowy mountains. Princess Tindra dreams of skating there. It isn't ready yet, but one day!",
      "Brrr! The Ice Kingdom is still being built, snowflake by snowflake."],
    caves: ["The caves and mines, full of glittering crystals. Bring a lantern! The way in isn't open yet.",
      "Deep in the caves, the old mine cart is waiting. The tunnels aren't ready yet. One day!"],
    unicorn: ["Unicorn Island, under its rainbow! Stardust says her cousins live there. We need a boat to get there. Soon!",
      "Look, the rainbow over Unicorn Island! Nobody can visit just yet. One day, we'll sail across."],
  },
};
// the little errands (version 63, src/features/quests.js): each friend's lost thing. `ask` when they first ask for help,
// `again` when tapped while it is still lost, `thanks` when it is found (all spoken by the friend), and `hint` when the
// errand badge is tapped (the storyteller). `all` is the storyteller once everyone has been helped.
const QUEST_LINES = {
  teddy: {
    ask: ["Oh no! I've lost Mr. Buttons, my teddy! I was playing in the hay with the ponies. Will you help me find him?"],
    again: ["Have you seen Mr. Buttons? He's honey-coloured, with a big pink bow."],
    thanks: ["Mr. Buttons! There you are! I missed you so much. He says thank you for looking."],
    bring: "Now take Mr. Buttons back to Clementine!",
    gift: "Mr. Buttons wants you to have these. Pink heart clips, from his pocket!",
    hint: "Clementine was playing in the hay in the Unicorn Stable. Look by the hay bales.",
  },
  spellbook: {
    ask: ["My spellbook has wandered off again. I was reading to the pumpkins in the kitchen garden. Could you look for it?"],
    again: ["Still no spellbook? It's purple, with a golden moon on the front."],
    thanks: ["My spellbook! Clever you. I'll put a little spell of thanks on you. There. You'll feel lucky all day."],
    hint: "Nocturna was reading in the kitchen garden. Look among the vegetable beds.",
    bring: 'Now take the spellbook back to Nocturna!',
    gift: 'And this is for you, little one. A moon necklace. It glows when you need it to.',
  },
  duck: {
    ask: ["Mochi's duck went for a swim, and now Mochi can't find him. Was it the fountain? Mochi thinks it was the fountain."],
    again: ["Duck? Little yellow duck? With a hat like Mochi's?"],
    thanks: ["Duck! Duck is back! Mochi is so happy. Mochi might have a little nap now."],
    hint: "Mochi's duck likes splashing. Look in the fountain in the courtyard.",
    bring: 'Now take the duck back to Mochi!',
    gift: "Mochi has a present. A duck. For your hair. Like Mochi's duck.",
  },
  horseshoe: {
    ask: ["My lucky golden horseshoe fell off when I was jumping in the paddock! Will you help me find it? It's ever so shiny."],
    again: ["Any sign of my golden horseshoe? It has a pink bow on it."],
    thanks: ["My lucky horseshoe! Now we'll both have a rainbow of luck! Thank you!"],
    hint: "Stardust was jumping in the pony paddock. Look on the sand inside the fence.",
    bring: 'Now take the golden horseshoe back to Stardust!',
    gift: "Here's a present for you! A unicorn headband, so we can be twins!",
  },
  paintpot: {
    ask: ["I put my rainbow paint pot down at the village market, and now it's gone! How will I paint the rainbows? Please help!"],
    again: ["Have you seen my paint pot? It's got every colour dripping down the sides."],
    thanks: ["My paints! Now I can paint a rainbow just for you! Thank you, you're a star!"],
    hint: "Iris was at the village market. Look by the stall with the red stripes.",
    bring: 'Now take the paint pot back to Iris!',
    gift: 'And I made you something! Rainbow flower clips, painted with my very own paints!',
  },
  musicbox: {
    ask: ["My little music box has gone missing! I took it to the lake to listen by the water. Would you be a dear and look for it?"],
    again: ["Any luck with my music box? It's red and gold, with a tiny dancer on top."],
    thanks: ["My music box! Listen, she's still dancing. Thank you, my dear. That was very kind."],
    hint: "Queen Julia was listening by the lake, near the boathouse. Look along the shore.",
    bring: 'Now take the music box back to Queen Julia!',
    gift: 'A gift for you, darling. A golden music note necklace, so you always have a song.',
  },
  iceskate: {
    ask: ["I've lost one of my ice skates! I was hoping the lake would freeze. Can you help me find it?"],
    again: ["Still looking for my skate? It's pale blue, with a snowflake on the side."],
    thanks: ["My skate! Now I just need the lake to freeze! Thank you, that was very kind of you."],
    hint: "Princess Tindra was waiting for the lake to freeze. Look along its far shore, by the reeds.",
    bring: 'Now take the ice skate back to Princess Tindra!',
    gift: 'This is for you. A snowflake tiara, from the Ice Kingdom. It never melts.',
  },
  flowers: {
    ask: ['Oh dear. I picked a bunch of flowers in the forest for the inn tables, and I put them down somewhere. Could you look for me, love?'],
    again: ['Any sign of my flowers? Roses and daisies, tied with a pink ribbon.'],
    thanks: ['My flowers! They will look lovely on the tables. Thank you, sweetheart.'],
    hint: 'Mum was picking flowers in Bramblemoon Forest. Look near the fallen log.',
    bring: 'Now take the flowers back to Mum!',
    gift: 'Here, love, I saved one for you. A rose, for your hair.',
  },
  plush: {
    ask: ['I took my cuddly unicorn to meet the real unicorns, and now I cannot find her! Will you help?'],
    again: ['Have you found my cuddly unicorn? She has a rainbow mane.'],
    thanks: ['You found her! She says she had a lovely time with her cousins. Thank you!'],
    hint: 'The village girl was playing on Unicorn Island. Look under the candyfloss trees.',
    bring: 'Now take the cuddly unicorn back to the village girl!',
    gift: 'I want you to have my best star necklace. Because you are my best friend.',
  },
  lantern: {
    ask: ['I left my lantern down in the mine. I need it to check on the ponies tonight. Could you fetch it?'],
    again: ['Still no lantern? It is a little brass one.'],
    thanks: ['My lantern! The ponies will be glad. Thank you kindly.'],
    hint: "The stable boy was in the Caves and Mines. Look near the miners' hut, by the rails.",
    bring: 'Now take the lantern back to the stable boy!',
    gift: 'Here. A lucky clover necklace. My grandad gave it to me. Now it is yours.',
  },
  wand: {
    ask: ['Tindra lent me her snowflake wand, and I dropped it in the snow. She will be so sad. Please help me find it.'],
    again: ['The snowflake wand is still lost. It sparkles, if the light catches it.'],
    thanks: ['Oh, thank you. Tindra will never know. Well. I will tell her. That is the right thing to do.'],
    hint: 'Moth was in the Ice Kingdom, sledging. Look on the red sled.',
    bring: 'Now take the snowflake wand back to Moth!',
    gift: "I made you a hat. A little witch's hat. Do not tell anyone I am nice.",
  },
  all2: ['You helped the village folk too! Everyone in Bramblemoon thinks you are wonderful.'],
  // version 97: a friend who has lost something asks for someone in particular, who comes over, does the errand and
  // brings it back (each errand's `bring` and `gift` above). `call` is the owner asking for them ({name}: who they want);
  // `helper` is each friend's own way of answering, by id, with `any` for anyone without their own
  you: ['Somebody wants to talk to you! Look for the little speech bubble.', 'Psst! A friend is calling you over. Can you see who?'],   // (version 116: errands are asked of you)
  wants: ['Somebody wants to talk to somebody! Look at the little faces.', 'Ooh, somebody is looking for a friend. Who could it be?'],
  call: { any: ['Has anyone seen {name}? I need to talk to them!'], mochi: ['Mochi needs {name}. Please.'] },
  go: ['Tap the lost thing when you find it, and off they go to get it.', 'Now, where could it be? Tap it when you spot it.'],
  carry: 'Now tap its owner, and it goes back to them.',
  helper: {
    any: { coming: ['Coming!'], accept: ['I will find it!'], found: ['Found it!'], giveBack: ['Here you are!'], thankYou: ['Thank you!'] },
    clementine: { coming: ['Coming!', 'I am coming!'], accept: ["Don't worry! I'll find it!"], found: ['I found it!', 'Here it is!'], giveBack: ['Here you go! I found it!', 'Look what I found!'], thankYou: ['Thank you!', 'I love it! Thank you!'] },
    julia: { coming: ['Coming, darling!'], accept: ['Leave it to me, darling. A queen always finds things.'], found: ['Aha! There you are.'], giveBack: ['Here you are, darling. Safe and sound.'], thankYou: ['Oh, how gorgeous! Thank you!'] },
    isla: { coming: ['On my way!'], accept: ['I will find it, I promise!'], found: ['Found it! Hooray!'], giveBack: ['Here it is! All safe.'], thankYou: ['Oh, thank you! It is beautiful!'] },
    nocturna: { coming: ['I shall swoop over.'], accept: ['Consider it found, darling.'], found: ['Found it. Obviously.'], giveBack: ['Here. Delivered, with a flourish.'], thankYou: ['For me? How delightfully kind.'] },
    mochi: { coming: ['Mochi is coming. Slowly.'], accept: ['Mochi will find it.'], found: ['Mochi found it.'], giveBack: ['For you. From Mochi.'], thankYou: ['Mochi says thank you.'] },
    stardust: { coming: ['Clip clop, coming!'], accept: ['I will gallop and find it!'], found: ['Found it! Clip clop!'], giveBack: ['Here you go! Delivered by unicorn!'], thankYou: ['Thank you! I love it!'] },
    iris: { coming: ['Flutter flutter, coming!'], accept: ['I will find it in a twinkle!'], found: ['Sparkly! I found it!'], giveBack: ['Here you are! Ta-da!'], thankYou: ['Ooh! Thank you, thank you!'] },
    mum: { coming: ['Coming, love!'], accept: ["Don't you worry, love. I'll find it."], found: ['There it is, bless it.'], giveBack: ['Here you are, sweetheart.'], thankYou: ['Oh, that is lovely. Thank you, love.'] },
    girl: { coming: ['Coming! Race you!'], accept: ['I will find it! I am good at finding!'], found: ['I found it! I found it!'], giveBack: ['Here! I found it all by myself!'], thankYou: ['Wow! Thank you!'] },
    stableboy: { coming: ['Coming.'], accept: ['I will find it. Leave it with me.'], found: ['Got it.'], giveBack: ['Here you go. Good as new.'], thankYou: ['Thank you. That is kind.'] },
    moth: { coming: ['Fine. I am coming.'], accept: ['I will find it. I am good at finding lost things.'], found: ['Found it. Of course.'], giveBack: ['Here. It was not hard.'], thankYou: ['Oh. Thank you. I like it. A lot.'] },
  },
  all: ["You've helped every friend find what they lost! What a kind helper. Look in the wardrobe: there's a heart locket, just for you."],
};
const TREASURE_LINES = {
  found: ['You found a treasure gem!', 'Ooh, a sparkly gem! Well done!', 'Another gem for the treasure chest!'],
  all: ['You found every treasure gem! Look at the fireworks! And look in the wardrobe for a new necklace!'],
  all2: ['Every single gem in all of Bramblemoon! You are the greatest treasure hunter ever. Look in the wardrobe: a crystal crown!'],
  hint: {
    scarecrow: "Look down by the scarecrow's feet in the kitchen garden.",
    oak: 'In Bramblemoon Forest, look near the roots of the big hollow oak.',
    waterfall: 'On Unicorn Island, look beside the pool under the rainbow waterfall.',
    snowman: 'In the Ice Kingdom, look behind the snowman in the top hat.',
    throne: "In the ice palace, look beside Princess Tindra's throne.",
    cart: 'In the Caves and Mines, look by the glowing crystals on the far side of the railway.',
    rainbow: 'At the lake, look by the foot of the rainbow on the far shore.',
    hay: "Something sparkles in the hay, in the pony paddock's shelter.",
    reeds: 'Something blue is hiding in the reeds on the far side of the lake.',
    ladder: 'Look at the foot of the treehouse ladder in the orchard.',
    barrow: 'Peek in the wheelbarrow of apples in the orchard.',
    balloon: 'Something is hiding under the hot-air balloon. Can you make it float away?',
    well: 'Look beside the well in the village square.',
    cat: "Moth's black cat is sitting near something shiny.",
    dollhouse: 'Look behind the tiny castle in the Secret Tower.',
    bed: 'Something glitters on the round bed in the Dream Room.',
    mushrooms: 'Down in the dungeon, look by the glowing mushrooms.',
    piano: 'Something sparkles on top of the piano in the ballroom.',
  },
};

// every place's lines in one list, for the voice tools: each has `arrive` (by friend) and lists spoken by the
// storyteller, unless `speakers` names someone else for a list (version 48)
// (version 124) outings: one of Sam's own cast wants to go somewhere special (src/content/outings.js). `ask` when you tap
// them, `done` when they are there, `wait` when they are there but it is the wrong time or their friend is missing, and
// the storyteller's `hint` of how to take them
const OUTING_LINES = {
  offer: ['Somebody wants to go on an outing! Look for the little map over their head.', 'Oh! A friend would love to go somewhere. Look for the little map!'],
  slide: ['Slide the sky along to morning!', 'Slide the sky along to midday!', 'Slide the sky along to evening!', 'Slide the sky along to midnight!'],
  yay: ['Hooray! What an outing. It goes in the journal!', 'An outing to remember! There is a new sticker in the journal.'],
  snowcastle: {
    ask: ['I want to build a snow castle. In the Ice Kingdom. A big one! Take me there. Boss orders!', 'Snow castle time! Take me to the Ice Kingdom, please. I am the boss!'],
    done: ['Look at my snow castle! It is the biggest, because I am the boss!', 'A snow castle with a snow throne. For me, silly!'],
    hint: 'Clementine wants to go to the Ice Kingdom. Tap her, then tap Places, and choose the Ice Kingdom!',
  },
  unicorns: {
    ask: ['Darling, I simply must see the unicorns on Unicorn Island. Take me, sweetie!', 'Sweetie, Mommy needs a little holiday. Unicorn Island, please. Fabulous!'],
    done: ['Unicorns! Absolutely fabulous, darling!', 'Look at me, dancing with unicorns. Brilliant plan, as always.'],
    hint: 'Julia wants to go to Unicorn Island. Tap her, then tap Places, and choose Unicorn Island!',
  },
  cloudnap: {
    ask: ['Mmm. Want a nap. On a cloud.', 'Mmm. The Dream Room. Soft clouds. Please.'],
    done: ['Mmm. Soft.', 'Mmm. Best nap.'],
    hint: 'Mochi wants a nap on a cloud in the Dream Room. Tap him, then tap Places, and choose the Dream Room!',
  },
  stars: {
    ask: ['Take me up the witch\'s crag at midnight. The stars are better there. Not that I care.', 'I need the stars for page ninety. The crag. At midnight. Fine, please.'],
    wait: ['Not yet. Stars come out at midnight. Obviously.'],
    done: ['There. Every star on page ninety. You did not see me smile.', 'Look up. That one is mine. Do not tell anyone.'],
    hint: 'Moth wants to see the stars from the witch\'s crag at midnight. Take her there, and slide the sky to midnight!',
  },
  mushrooms: {
    ask: ['I need mushrooms for my soup, love. The forest has the best ones. Will you take me?', 'Soup needs mushrooms, my lamb. Off to the forest?'],
    done: ['Lovely mushrooms! Soup for everyone tonight, my lambs.', 'Look at these beauties, love. Mind your fingers.'],
    hint: 'Mum wants to pick mushrooms in Bramblemoon Forest. Tap her, then tap Places, and choose the forest!',
  },
  crystals: {
    ask: ['Is it true there are glowing crystals in the caves? Can we go? Can we? Can we?', 'Caves! Crystals! Mine carts! Can you take me? Please?'],
    done: ['Real crystals! Why do they glow? Who put them here? Can I take one home?', 'Wow! It is all sparkly! Is that a mine cart? Can I ride it?'],
    hint: 'The village girl wants to see the crystals in the Caves. Tap her, then tap Places, and choose the Caves!',
  },
  unicornboy: {
    ask: ['Um. Could I brush Stardust at the paddock? Um. If she comes too?', 'Um. The paddock. With Stardust. Um. Please?'],
    wait: ['Um. Where is Stardust? She has to come too.'],
    done: ['Um. She likes me. She really likes me.', 'There you go, Stardust. All shiny.'],
    hint: 'The stable boy wants to brush Stardust at the paddock. Take them both there!',
  },
  mermaids: {
    ask: ['Mommy! I want to swim with the mermaids. Bring Mommy too! Boss orders!', 'Mermaid Lagoon! Me and Mommy. Now, please!'],
    wait: ['Where is Mommy? Mommy has to come too, silly!'],
    done: ['Mommy, look! Mermaids! I am a mermaid princess!', 'Swimming with Mommy is the best. I am the boss of the sea!'],
    hint: 'Clementine wants to swim in Mermaid Lagoon with Julia. Take them both there!',
  },
  cauldron: {
    ask: ['Moth has a cauldron in her tower! Can we both go? Me and Moth? Can we?', 'I want to see a real spell! In Moth\'s tower! With Moth!'],
    wait: ['Where is Moth? It is her tower. She has to come too!'],
    done: ['Bubble bubble! Is it a real spell? Is it? What does it do?', 'It smells like stars! Moth, can I stir it?'],
    hint: 'The village girl wants to see the cauldron in the Witch\'s Tower, with Moth. Take them both there!',
  },
  ball: {
    ask: ['Darling, tonight there is a ball. Take me to the ballroom this evening. I shall dance!', 'Evening, the ballroom, me. Fabulous, sweetie.'],
    wait: ['Not yet, darling. Balls are in the evening.'],
    done: ['Twirl, twirl, darling! Is everyone looking? Good.', 'The queen of the ball. Naturally.'],
    hint: 'Julia wants to dance in the ballroom in the evening. Take her there, and slide the sky to evening!',
  },
  lookout: {
    ask: ['Um. Can I go up by the bell tower in the village? You can see everything. Um. Please?', 'Um. The bell tower hill. I like it up there. The geese cannot get me.'],
    done: ['Um. Look. You can see the whole village. And no geese.', 'Um. I can see the ponies from here. Hello, ponies!'],
    hint: 'The stable boy wants to go up the bell tower hill in the village. Tap him, then tap the steps up to the bell tower!',
  },
  beanstalk: {
    ask: ['There is a beanstalk in the forest that goes right up into the sky. Take me up it. For science. Obviously.', 'I need to see the Cloud Kingdom. Page one hundred. Take me up the beanstalk.'],
    done: ['A golden goose. Write that down. No, I will. Page one hundred and one.', 'Fine. It is wonderful up here. Do not tell anyone I said that.'],
    hint: 'Moth wants to climb the beanstalk to the Cloud Kingdom. Tap her, then tap Places, and choose the Cloud Kingdom!',
  },
  lighthouse: {
    ask: ['There is a lighthouse at the sea cliffs! Can we climb it? Can we? All the way to the top?', 'How high is the lighthouse? Can you see the whole sea from the top? Can we go?'],
    done: ['I can see everything! Is that a boat? Where is it going? Hello, boat!', 'The top of the lighthouse! I am the highest girl in Bramblemoon!'],
    hint: 'The village girl wants to climb the lighthouse at the Sea Cliffs. Take her there, then tap the lighthouse\'s balcony!',
  },
  boat: {
    ask: ['Mmm. The lake. Warm water. Please.', 'Mmm. Want a bath. At the lake.'],
    done: ['Mmm. Warm.', 'Mmm. Happy.'],
    hint: 'Mochi wants a warm bath at the lake. Tap him, then tap Places, and choose the lake!',
  },
};

// (version 125) favourite things: the storyteller, when you catch a friend doing one (src/content/favourites.js)
const FAVOURITE_LINES = {
  'clementine:dance': 'Clementine loves dancing! That goes in the journal.',
  'clementine:magic|sparkle': 'Clementine loves spooky magic! That goes in the journal.',
  'clementine:eat|tea': 'Clementine loves pancakes! That goes in the journal.',
  'julia:sing': 'Julia loves singing! That goes in the journal.',
  'julia:dance': 'Julia loves dancing at the ball! That goes in the journal.',
  'julia:eat|drink|tea': 'Julia loves her coffee! That goes in the journal.',
  'mochi:sleep|nap': 'Mochi loves naps! That goes in the journal.',
  'mochi:bathe|splash': 'Mochi loves warm baths! That goes in the journal.',
  'mochi:eat|tea': 'Mochi loves snacks! That goes in the journal.',
  'moth:read': 'Moth loves reading! That goes in the journal. Do not tell her.',
  'moth:stargaze|look': 'Moth loves the stars! That goes in the journal.',
  'moth:brew|magic': 'Moth loves making potions! That goes in the journal.',
  'mum:stir': 'Mum loves cooking soup! That goes in the journal.',
  'mum:bake': 'Mum loves baking! That goes in the journal.',
  'mum:sit|tea': 'Mum loves a nice cup of tea! That goes in the journal.',
  'girl:play|prance': 'The village girl loves playing! That goes in the journal.',
  'girl:dance': 'The village girl loves dancing! That goes in the journal.',
  'girl:look': 'The village girl loves exploring! That goes in the journal.',
  'alexander:look': 'Alexander loves keeping watch! That goes in the journal.',
  'alexander:dance': 'Alexander loves dancing at the ball! That goes in the journal.',
  'alexander:tea': 'Alexander loves tea parties! That goes in the journal.',
  'stableboy:brush': 'The stable boy loves brushing the ponies! That goes in the journal.',
  'stableboy:eat|tea': 'The stable boy loves apples! That goes in the journal.',
  'stableboy:look|sit': 'The stable boy loves quiet places! That goes in the journal.',
};

// (version 126) days that are different: the storyteller says what is on, a friend who loves it has a word
const DAY_LINES = {
  announce: {
    market: 'It is market day in the village! There are stalls full of treats in the square.',
    ball: 'Tonight there is a ball! In the evening everyone will dance in the ballroom.',
    moon: 'Tonight is a full moon! At night the Witch\'s Tower glows, and the bats come out to play.',
    rain: 'It is a rainy day! Puddles everywhere, and the frogs are very happy about it.',
  },
  fan: {
    market: ['Market day, my lambs! Fresh buns, and mind your pennies.', 'Off to the market, love. I want the best apples before they go.', "The cheese stall is my favourite, love. Don't tell the baker.", 'Mind your pockets, dears, and save some room for a bun!'],
    ball: ['Tonight, darling, we dance. I have the perfect gown. Of course I do.', 'A ball! Brilliant. Everyone will be looking at me, sweetie.', 'Sweetie, the ball is tonight. Mommy needs three hours to get ready.', 'I shall dance every dance, darling. Even the silly ones.', 'A crown, a gown and a twirl. That is all a queen needs, sweetie.'],
    moon: ['Full moon. The tower likes it. So do I. Shh.', 'The bats are out tonight. They are my friends. Do not make it weird.', 'The moon is full. Good for spells. Better for staring at.', "Full moon. Even my cat is excited. She's pretending not to be.", 'On full moon nights the bats sing. Quietly. Listen.'],
    rain: ['Puddles! I am the boss of splashing!', 'Rain, rain, I am the boss of you! Splash!', 'Splash! I am the boss of puddles!', 'Mommy, I need my wellies! No, my spooky wellies!', 'Rain is just the sky having a bath. I love baths!'],
  },
  treat: {
    buns: 'A warm sticky bun from the market! Yum.',
    fruit: 'A shiny red apple from the fruit stall! Crunch.',
    flowers: 'A little posy of flowers from the flower stall. How pretty!',
  },
  frog: ['Ribbit! Hop, hop, hop!', 'A happy frog! Ribbit, ribbit!'],
};

// (version 127) the Sea Cliffs, down the village's south lane (src/places/cliffs.js)
const CLIFF_LINES = {
  narrator: ['The Sea Cliffs! The land ends here, high over the sparkling sea. Look, a lighthouse, and a windmill on the hill!', 'Down the lane, past the signpost, and here are the Sea Cliffs. Can you hear the gulls?'],
  lamp: ['Hoo-hoo! The lighthouse flashes its lamp, so the boats know the way home.', 'Flash! The lamp in the lighthouse shines out over the sea.'],
  mill: ['Whoosh! The windmill\'s sails whirl round and round.', 'Round and round go the windmill\'s sails!'],
  gulls: ['Squawk! The gulls swoop and wheel over the sea.', 'Look at the gulls go! They are playing in the wind.'],
  arrive: {
    clementine: ['The sea! It is mine now, because I am the boss.', 'Boo! Did I scare the gulls? Ha!'],
    julia: ['Darling, this sea breeze is doing wonders for my hair.', 'The sea! Fabulous. Somebody take my picture by the lighthouse.'],
    mochi: ['Mmm. Windy.', 'Mmm. Nice view. Nap now.'],
    moth: ['A lighthouse. It is basically a tower with a hobby.', 'The stars will be good from up there. Not that I care.'],
    mum: ['Mind the edge, my lambs. That is what the fence is for.', 'Lovely sea air, love. Good for the soup.'],
    girl: ['The sea! How far does it go? Is there another island? Can we climb the lighthouse?', 'A windmill! How does it turn? Is it the wind? Is it magic?'],
    stableboy: ['Um. It is very high. I will stay by the fence.', 'Um. No geese here. Just gulls. Gulls are fine. I think.'],
    isla: ['The sea is so blue today!', 'Look at the waves sparkle!'],
    nocturna: ['The lighthouse has a lovely glow. Like a cauldron, but taller.', 'The wind is whispering spells. Mwa-ha-ha.'],
    stardust: ['Neigh! I can see the whole sea!', 'The wind in my mane!'],
    iris: ['Sparkly sea! Sparkly sky! Sparkly everything!', 'I want to fly with the gulls!'],
  },
};

// (version 128) getting about: the storyteller, when a friend rides something
const RIDE_LINES = {
  balloon: 'Up, up and away! Hold on tight. Look, you can see the whole kingdom!',
  boat: 'All aboard! Row, row, row the boat, gently round the lake.',
  cart: 'All aboard the mine cart! Clickety clack, round the cave and back!',
  carriage: 'The golden carriage is off down the road to the village. Clip clop, clip clop!',
};

// (version 129) homes that grow: a new keepsake on a friend's memory shelf
const KEEPSAKE_LINES = { new: ['Something new has gone on a memory shelf at home, to remember the day by. Go and have a look!'] };

// (version 132) the mission board in Clementine's tower, when nobody wants anything just now
const MISSION_LINES = { none: ['Nothing on the mission board just now. Why not go exploring? Tap Places and pick somewhere new!', 'The mission board is empty for now. Somebody will want something soon. Shall we go for a walk?', 'Nothing on the board yet. Shall we visit Mochi? He is probably napping somewhere sunny.', 'The board is empty. Why not take Clementine to see somebody new?', 'No missions just now. Somebody might have a letter for the princess soon!'] };

// (version 133) the Cloud Kingdom, up the beanstalk in the forest (src/places/clouds.js)
const CLOUD_LINES = {
  narrator: ['Up, up the beanstalk, all the way to the Cloud Kingdom! Look, a castle made of sunshine.', 'The Cloud Kingdom! Bouncy clouds, a golden harp and a golden goose. Mind your step!'],
  harp: ['The golden harp plays all by itself. What a lovely tune!', 'Plink, plonk, plink! The cloud harp sings.'],
  goose: ['Honk! The golden goose has laid a golden egg! Look how it sparkles.', 'Honk honk! Another golden egg. Off it rolls, into the clouds!'],
  arrive: {
    clementine: ['A castle in the clouds! It is mine now. I am the boss of the sky.', 'Boo! Did I scare the clouds? They are so bouncy!'],
    julia: ['Darling, a sky castle! Finally, somewhere fabulous enough for me.', 'The clouds match my hair today, sweetie. Brilliant.'],
    mochi: ['Mmm. Soft. Nap here.', 'Mmm. Cloud. Like a big pillow.'],
    moth: ['A beanstalk to the sky. Fine. For science.', 'The stars will be closer from up here. Not that I care.'],
    mum: ['Goodness, love, all those stairs! Mind you wrap up warm up here.', 'Clouds as soft as my bread rolls, my lambs.'],
    girl: ['We climbed a beanstalk! How tall was it? Is there a giant? Can I bounce?', 'A golden goose! Does she really lay golden eggs? Can I see?'],
    stableboy: ['Um. It is very high. I will not look down. Um. Too late.', 'Um. No geese. Oh. One golden goose. She seems nice.'],
    isla: ['Clouds like snow, but warm!', 'What a view from up here!'],
    nocturna: ['A castle in the sky. How deliciously dramatic.', 'The wind up here whispers spells.'],
    stardust: ['Neigh! I am galloping on the clouds!', 'The sky is my meadow!'],
    iris: ['Rainbow bridges! My favourite!', 'I can fly AND bounce here!'],
  },
};

// Clementine's adventures (version 140, src/content/adventures.js): the letter, each step's hint (the storyteller), what
// the friend who makes the prize says (`ask` when she first comes, `remind` if tapped on the way, `done` as they give it),
// the storyteller on each thing found, and Clementine's thank you. The letter is read aloud when it opens.
const ADVENTURE_LINES = {
  letter: ['A letter has come for Princess Clementine! Somebody wants to make her something special.', 'Oh! A letter for Princess Clementine. I wonder who it is from?'],
  later: ['The letter will wait. Tap it whenever you are ready!'],
  needClem: ['This is for Princess Clementine! Bring her here to pick it up.'],
  notYet: ['The moonbeam only comes out when the moon is up. Slide the sky along to evening!'],
  got: ['Got it! Boss orders!', 'Ooh, sparkly! That is mine now.', 'Into my pocket. I am the boss of finding things!'],
  yay: ['Hooray! An adventure done, and something new for the wardrobe!'],
  next: ['Keep an eye out. Somebody else wants to make you something too!'],
  moonCape: {
    letter: 'Dear Princess Clementine. I am making a cape out of moonlight, for a princess with a spooky side. Come to my hideout. Tell no one. From Moth.',
    hint: ['Take Princess Clementine to see Moth in her hideout, up in the old sawmill in the village.', 'Moth needs a silver cobweb. Take Princess Clementine down to the dungeon to look for one!', "Now a moonbeam! Take Princess Clementine up the witch's crag. The moonbeam only comes out in the evening and at midnight.", 'Clementine has the cobweb and the moonbeam! Take her back to Moth in her hideout.'],
    ask: ['You came. Good. I am making a cape. Out of moonlight. For a princess with a spooky side.', 'Hmph. I need a silver cobweb from the dungeon, and a moonbeam from the crag. Bring them here. Do not tell anyone.'],
    remind: ['The cobweb is in the dungeon. The moonbeam is on the crag. At night. Obviously.'],
    found: { cobweb: 'A silver cobweb! It shimmers like frost.', moonbeam: 'A moonbeam! Cool and glowing, like a tiny moon.' },
    done: ['Hold still. There. A Moonlight Cape. Very spooky. Very you.', 'It suits you. Do not make a big deal of it. Hmph.'],
    thanks: ['My Moonlight Cape! I am the spookiest princess in the whole kingdom!', 'Thank you, Moth! Now I am spooky and sparkly!'],
  },
  rainbowTrain: {
    letter: 'My darling Clementine! There is going to be a grand ball, and my princess needs the most fabulous train in the kingdom. A rainbow ribbon train! Come and see me in the throne room. Love, Mommy.',
    hint: ['Take Princess Clementine to see Queen Julia in the throne room.', 'Queen Julia needs rainbow drops. Take Princess Clementine to Unicorn Island to find them!', 'Now the silkiest ribbon in the kingdom! Take Princess Clementine to the village market.', 'Clementine has the rainbow drops and the ribbon! Take her back to Queen Julia in the throne room.'],
    ask: ['Darling! There is a ball coming, and my princess needs a train. A rainbow ribbon train! Absolutely fabulous.', 'Bring me rainbow drops from Unicorn Island, sweetie, and the silkiest ribbon from the village market. Mommy will do the rest.'],
    remind: ['Rainbow drops from Unicorn Island, darling, and ribbon from the village market. Chop chop!'],
    found: { raindrops: "Rainbow drops from the unicorns' waterfall! They twinkle every colour.", ribbon: 'The silkiest ribbon in the whole market!' },
    done: ['Turn around, sweetie. Ta-da! A rainbow ribbon train. You will be the star of the ball!', 'Fabulous, darling. Simply fabulous. Just like your mother.'],
    thanks: ['My rainbow train! Look how it swishes, Mommy!', 'Thank you, Mommy! I am going to twirl all night!'],
  },
  bakingApron: {
    letter: 'Dear Clementine. It is baking day at the inn, and every good baker needs an apron. I have sewn you one, with lace and little strawberries. Come and help me, love! From Mum.',
    hint: ['Take Princess Clementine to see Mum at the inn in the village.', 'Mum needs strawberries. Take Princess Clementine to the kitchen garden to pick some!', 'Now a sack of flour! Take Princess Clementine to the village market.', 'Clementine has the strawberries and the flour! Take her back to Mum at the inn.'],
    ask: ['There she is, my little baker! I have made you an apron, love. Just needs finishing.', 'We need strawberries from the kitchen garden, and flour from the market. Off you pop!'],
    remind: ['Strawberries from the garden, love, and flour from the market. Then we bake!'],
    found: { strawberries: 'Big red strawberries, warm from the sun!', flour: 'A little sack of flour, soft as snow.' },
    done: ['Arms up! There. Your very own baking apron. Doesn\'t she look a picture?', 'Now, let\'s make the biggest strawberry cake in Bramblemoon!'],
    thanks: ['My apron has strawberries on it! Thank you, Mum!', 'I am the boss baker now! Cake time!'],
  },
  friendBracelets: {
    letter: 'Clementine! I want to make us friendship bracelets. One for you and one for me, so we are best friends forever. Meet me in the village! From your friend in the village.',
    hint: ['Take Princess Clementine to the village to see the village girl.', 'The bracelets need shells. Take Princess Clementine to the Sea Cliffs to find some!', 'Now shiny beads! Take Princess Clementine to the Caves to find crystal beads.', 'Clementine has the shells and the beads! Take her back to the village girl in the village.'],
    ask: ['You came! Let\'s make friendship bracelets. One for you, one for me!', 'We need tiny shells from the Sea Cliffs, and shiny beads from the Caves. Ready? Go!'],
    remind: ['Shells from the Sea Cliffs, and beads from the Caves! Hurry, hurry!'],
    found: { shells: 'Tiny pink shells, with the sea still in them!', beads: 'Crystal beads from the Caves, every colour of the rainbow!' },
    done: ['Hold out your wrist! There. Now we match. Best friends forever!', 'Hee hee! Whenever you look at it, you have to think of me!'],
    thanks: ['Best friends forever! Thank you!', 'Our bracelets match! I am never taking it off!'],
  },
  ponyRosette: {
    letter: 'Dear Princess Clementine. The ponies voted, and you are their favourite princess. I made you a rosette, like the prize ponies get. It just needs finishing. Come to the paddock. From the stable boy.',
    hint: ['Take Princess Clementine to see the stable boy in the paddock.', 'The ponies want an apple. Take Princess Clementine to the lake to find one!', 'Now a silver hair from a unicorn! Take Princess Clementine to Unicorn Island.', 'Clementine has the apple and the unicorn hair! Take her back to the stable boy in the paddock.'],
    ask: ['Um. Hello, Princess. The ponies voted. You are their favourite.', 'I need an apple from the lake, for the ponies, and a silver unicorn hair, for the rosette. If that is okay.'],
    remind: ['An apple from the lake, and a unicorn hair from the island. Please.'],
    found: { apple: 'A shiny red apple. The ponies will love it!', unicornHair: 'A silver unicorn hair! It glitters like starlight.' },
    done: ['There. A prize rosette. For the best princess. The ponies say so.', 'The ponies are very happy. So am I. Um. Thank you.'],
    thanks: ['A real prize rosette! The ponies love me best!', 'Thank you! I will wear it when I ride!'],
  },
  blossomCrown: {
    letter: 'Dear Clementine. Mmm. I have a clementine hat. You should have one too. A crown of clementine blossoms. Come to the garden. From Mochi.',
    hint: ['Take Princess Clementine to see Mochi in the kitchen garden.', 'Mochi needs clementine blossoms. Take Princess Clementine to Bramblemoon Forest to find them!', 'Now golden thread to tie them with! Take Princess Clementine to the inn in the village. Mum has left some out.', 'Clementine has the blossoms and the thread! Take her back to Mochi in the kitchen garden.'],
    ask: ['Mmm. Clementine. I have a clementine hat. You should have one too.', 'A crown. Of clementine blossoms. Blossoms are in the forest. Thread is at the inn. Mmm. Go.'],
    remind: ['Blossoms. Forest. Thread. Inn. Mmm.'],
    found: { blossoms: 'Clementine blossoms! They smell like sunshine.', thread: 'A reel of golden thread, from Mum at the inn.' },
    done: ['Mmm. Done. A clementine crown. Now we match.', 'We are twins. Mmm. Very handsome. Both of us.'],
    thanks: ['We match, Mochi! Clementine twins!', 'My blossom crown! Thank you, Mochi. You are the best capybara.'],
  },
};
const PLACE_LINES = { clouds: CLOUD_LINES, cliffs: CLIFF_LINES, crag: CRAG_LINES, tower: TOWER_LINES, dungeon: DUNGEON_LINES, nest: NEST_LINES, ballroom: BALLROOM_LINES, village: VILLAGE_LINES, inn: INN_LINES, hideout: HIDEOUT_LINES, garden: GARDEN_LINES, paddock: PADDOCK_LINES, lake: LAKE_LINES, dream: DREAM_LINES, forest: FOREST_LINES, island: ISLAND_LINES, ice: ICE_LINES, caves: CAVE_LINES, icehall: ICEHALL_LINES, lagoon: LAGOON_LINES };

export { MORE_PAIRS, ADVENTURE_LINES, CLOUD_LINES, MISSION_LINES, KEEPSAKE_LINES, RIDE_LINES, CLIFF_LINES, DAY_LINES, FAVOURITE_LINES, OUTING_LINES, BIRTHDAY_LINES, CRAG_LINES, POTION_LINES, TOWER_LINES, STYLE_LINES, HIDE_LINES, SEASON_LINES, LAGOON_LINES, PRESENT_LINES, ICEHALL_LINES, CAVE_LINES, ICE_LINES, ISLAND_LINES, FOREST_LINES, MAP_LINES, QUEST_LINES, TREASURE_LINES, WEATHER_LINES, DREAM_LINES, LAKE_LINES, WISH_LINES, BALLROOM_LINES, GARDEN_LINES, PADDOCK_LINES, PLACE_LINES, HIDEOUT_LINES, INN_LINES,  DUNGEON_LINES, LINES, MOMENT_LINES, NARRATION, NEST_LINES, PAIRS, PORTRAIT_LINES, SLEEPING_LINES, SLOT_WORD, TEA_LINES, VILLAGE_LINES };
