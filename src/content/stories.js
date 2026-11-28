// Bedtime stories (version 71): short picture-book stories about the friends and the places of Bramblemoon, read aloud
// by the storyteller page by page (every page is recorded, as the storyteller's lines). Plain data, read by
// src/ui/storybook.js; tools/export_lines.mjs sends every page to the voice tools. Each story: an id, a title, who is in it
// (`cast`, friend ids: their portraits guide the painting), its picture (assets/stories/<id>.webp, painted by
// tools/paint_story.py from `scene`) and its pages. Keep pages short: a sentence or three each.
const STORIES = [
  {
    id: 'snowflake', title: 'The Lost Snowflake', cast: ['isla', 'stardust'],
    scene: 'Princess Tindra, an ice princess in a pale blue gown, and Stardust, a little rainbow-maned unicorn, searching a snowy courtyard before a small ice palace at dusk, a single big glowing snowflake hiding under a snowman\'s hat, penguins in scarves watching',
    pages: [
      'High in the mountains, in the Ice Kingdom, every snowflake has a place to be. But one evening, Princess Tindra counted, and one was missing.',
      '"It is the littlest snowflake," said Tindra. "The one that sparkles the brightest. Without it, the northern lights will not come out tonight."',
      'Stardust trotted through the snow. She looked behind the ice swan. She looked under the red sled. She even asked the penguins, who only giggled.',
      'Then Stardust noticed something. The snowman with the top hat was smiling a very big smile. Too big, for a snowman.',
      '"Excuse me," said Stardust politely. The snowman lifted his hat, and there was the littlest snowflake, warm and cosy, fast asleep.',
      'Tindra laughed and tucked it gently into the sky. And that night, the northern lights danced brighter than ever. The end.',
    ],
  },
  {
    id: 'fairyring', title: 'The Fairy Ring', cast: ['iris', 'clementine'],
    scene: 'Iris, a tiny rainbow fairy with wings, and Princess Clementine, a little princess with long dark hair, in a moonlit forest glade, tiny glowing fairies dancing round a ring of red-spotted mushrooms, glowing blue mushrooms and fireflies, a big hollow oak with a little door behind',
    pages: [
      'Deep in Bramblemoon Forest there is a ring of red-spotted mushrooms. Iris says that is where the fairies dance, when everyone else is asleep.',
      'One night, Clementine could not sleep at all. So she tiptoed to the forest with her glowing lantern, and Iris fluttered along beside her.',
      'The little mushrooms glowed blue and lilac, and the fireflies blinked hello. Then they heard it. Tiny music, like bells made of dewdrops.',
      'In the fairy ring, a hundred little fairies were dancing round and round. "Come and join us," they sang, "but you must dance very, very softly."',
      'So Clementine danced on her tiptoes, as softly as a feather, and Iris twirled until her wings made rainbows in the moonlight.',
      'When the dance was over, Clementine yawned an enormous yawn. Iris carried her home on a moonbeam, and she was asleep before she reached her bed. The end.',
    ],
  },
  {
    id: 'crystalsong', title: 'The Crystal Song', cast: ['stardust', 'julia'],
    scene: 'Stardust, a little rainbow-maned unicorn, and Queen Julia, a queen in a red gown with a crown, on a round green island in a turquoise sea, a row of six glowing pastel crystals, unicorns and foals gathering round, a rainbow waterfall and a big rainbow overhead',
    pages: [
      'On Unicorn Island there are six crystals in a row, each a different colour. Every evening, the unicorns sing them a song, so the rainbow will come back tomorrow.',
      'But one evening, the littlest foal had a sore throat, and could not sing her note. Without her note, the song would not be finished.',
      'Stardust and Queen Julia had come to visit. "Perhaps I could help," said Julia. "I do love to sing."',
      'So the unicorns sang the first five notes, and Queen Julia sang the sixth, the highest and the clearest of them all.',
      'The crystals glowed, and the waterfall sparkled, and a rainbow burst across the sky, brighter than anyone had ever seen.',
      'The littlest foal nuzzled Julia to say thank you. And Julia promised to come back and sing every evening, until her throat was better. The end.',
    ],
  },
  {
    id: 'minecart', title: 'Mochi and the Mine Cart', cast: ['mochi'],
    scene: 'Mochi, a round capybara wearing a little orange clementine hat, riding happily in a wooden mine cart heaped with colourful gems on a looping railway in a cave lit by glowing crystals and lanterns, a mole miner in a yellow helmet waving, glowing fish in an underground pool',
    pages: [
      'Mochi does not like to hurry. Mochi likes naps, and baths, and very slow walks. But one day, Mochi found the Caves and Mines.',
      'In the great cavern there was a little railway, and on the railway was a mine cart, heaped with gems of every colour.',
      'A mole in a yellow helmet peeped out. "Would you like a ride?" he asked. Mochi thought about it for a very long time. Then Mochi climbed in.',
      'Clickety clack! Round went the cart, past the glowing fish, past the singing crystals, past the lanterns. Round and round and round!',
      'When the cart stopped, Mochi sat very still. The mole was worried. "Was it too fast?" he asked.',
      '"Again," said Mochi. And so they went round again, and again, and again, until it was time for a nice long nap. The end.',
    ],
  },
  {
    id: 'midnightfeast', title: 'The Midnight Feast', cast: ['nocturna', 'clementine'],
    scene: 'Nocturna, a young night witch in a purple hat and cloak, and Princess Clementine in her nightgown, having a secret midnight feast of cakes and cocoa on a rug by a cosy castle fireplace, a moon in the window, a sleepy capybara and other friends peeking in',
    pages: [
      'At midnight, the castle is very quiet. Everyone is asleep. Well. Almost everyone.',
      'Nocturna the night witch tapped on Clementine\'s door. "Psst," she whispered. "It is a midnight feast. But it is a secret."',
      'They crept down to the kitchen. Nocturna waved her wand, and out of the oven came cakes, and cocoa, and a whole bowl of sugared plums.',
      'But the smell of cake floated up the stairs. Soon Mochi wandered in, and then Iris, and then Stardust, and then Tindra, all rubbing their eyes.',
      '"I thought it was a secret," said Clementine. "It was," smiled Nocturna. "But a feast is much better with friends."',
      'So they all ate cake by the fire until the moon went to bed. And in the morning, nobody could understand why Queen Julia\'s cake was gone. The end.',
    ],
  },
];

export { STORIES };
