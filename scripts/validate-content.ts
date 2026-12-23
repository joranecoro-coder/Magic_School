import { ContentValidationError, loadContent } from '../server/content';

try {
  const content = loadContent(process.argv[2]);
  const questions = content.onboarding.wand.questions.length + content.onboarding.sorting.questions.length;
  console.log('Контент в порядке.');
  console.log(`Каталог: ${content.contentDir}`);
  console.log(`Дома: ${content.houses.length}, стартовые палочки: ${content.wands.length}, предметы: ${content.items.length}, сундуки: ${content.chests.length}`);
  console.log(`Вопросов онбординга: ${questions}; глав сюжета: ${content.story.length}`);
} catch (error) {
  if (error instanceof ContentValidationError) {
    console.error('Контент НЕ прошёл проверку:');
    for (const issue of error.issues) console.error(` - ${issue}`);
  } else {
    console.error((error as Error).message);
  }
  process.exit(1);
}
