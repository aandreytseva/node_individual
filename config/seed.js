const bcrypt = require('bcrypt');
const { User, Brand, Car } = require('../models');

// Начальные данные создаются только при первом запуске (пустая база)
async function seed() {
  if (await User.count() > 0) return;

  console.log('Первый запуск: создаю начальные данные...');

  await User.bulkCreate([
    { name: 'Администратор', email: 'admin@example.com', password: await bcrypt.hash('admin123', 10), role: 'admin' },
    { name: 'Тестовый пользователь', email: 'user@example.com', password: await bcrypt.hash('user123', 10), role: 'user' }
  ]);

  const brands = await Brand.bulkCreate([
    { name: 'Toyota', country: 'Япония', foundedYear: 1937, warrantyYears: 5, description: 'Крупнейший японский автопроизводитель, известный надёжностью и гибридными технологиями.' },
    { name: 'BMW', country: 'Германия', foundedYear: 1916, warrantyYears: 3, description: 'Немецкий производитель премиальных автомобилей с акцентом на динамику.' },
    { name: 'Volkswagen', country: 'Германия', foundedYear: 1937, warrantyYears: 2, description: 'Массовые автомобили для города и семьи.' },
    { name: 'Hyundai', country: 'Южная Корея', foundedYear: 1967, warrantyYears: 5, description: 'Корейский бренд с большим выбором кроссоверов и длинной гарантией.' },
    { name: 'Tesla', country: 'США', foundedYear: 2003, warrantyYears: 4, description: 'Производитель электромобилей.' }
  ]);
  const id = Object.fromEntries(brands.map((b) => [b.name, b.id]));

  await Car.bulkCreate([
    { brandId: id.Toyota, model: 'Camry', vin: 'JTNB11HK5J3000101', year: 2022, price: 28500, mileage: 18000, bodyType: 'Седан', fuelType: 'Бензин', transmission: 'Автомат', color: 'Белый', status: 'В наличии', description: 'Комплектация Prestige, один владелец.' },
    { brandId: id.Toyota, model: 'RAV4 Hybrid', vin: 'JTMW1RFV8LD000202', year: 2023, price: 36900, mileage: 7500, bodyType: 'Кроссовер', fuelType: 'Гибрид', transmission: 'Вариатор', color: 'Серый', status: 'В наличии', description: 'Полный привод, расход около 5,5 л/100 км.' },
    { brandId: id.Toyota, model: 'Land Cruiser 300', vin: 'JTMHV05J804000303', year: 2024, price: 89000, mileage: 0, bodyType: 'Внедорожник', fuelType: 'Дизель', transmission: 'Автомат', color: 'Чёрный', status: 'Забронирован', description: 'Новый автомобиль, максимальная комплектация.' },
    { brandId: id.BMW, model: 'X5 xDrive40i', vin: 'WBACR6105L9000404', year: 2021, price: 52000, mileage: 41000, bodyType: 'Внедорожник', fuelType: 'Бензин', transmission: 'Автомат', color: 'Синий', status: 'В наличии', description: 'Пакет M Sport, панорамная крыша.' },
    { brandId: id.BMW, model: '320d', vin: 'WBA8E5105J5000505', year: 2019, price: 24500, mileage: 89000, bodyType: 'Седан', fuelType: 'Дизель', transmission: 'Автомат', color: 'Белый', status: 'Продан', description: 'Обслуживался у официального дилера.' },
    { brandId: id.BMW, model: 'i4 eDrive40', vin: 'WBY73AW05N8000606', year: 2023, price: 57500, mileage: 12000, bodyType: 'Купе', fuelType: 'Электро', transmission: 'Автомат', color: 'Серый', status: 'В наличии', description: 'Запас хода до 590 км.' },
    { brandId: id.Volkswagen, model: 'Golf', vin: 'WVWZZZAUZK8000707', year: 2020, price: 17800, mileage: 56000, bodyType: 'Хэтчбек', fuelType: 'Бензин', transmission: 'Робот', color: 'Красный', status: 'В наличии', description: 'Экономичный городской хэтчбек.' },
    { brandId: id.Volkswagen, model: 'Passat Variant', vin: 'WVWZZZ3CZLE000808', year: 2020, price: 21900, mileage: 98000, bodyType: 'Универсал', fuelType: 'Дизель', transmission: 'Робот', color: 'Чёрный', status: 'В наличии', description: 'Вместительный семейный универсал.' },
    { brandId: id.Volkswagen, model: 'Multivan', vin: 'WV2ZZZ7HZMH000909', year: 2021, price: 46000, mileage: 34000, bodyType: 'Минивэн', fuelType: 'Дизель', transmission: 'Робот', color: 'Серебристый', status: 'Забронирован', description: '7 мест, раздвижные двери с обеих сторон.' },
    { brandId: id.Hyundai, model: 'Tucson', vin: 'KMHJ381ABNU001010', year: 2022, price: 27400, mileage: 22000, bodyType: 'Кроссовер', fuelType: 'Бензин', transmission: 'Автомат', color: 'Зелёный', status: 'В наличии', description: 'Гарантия производителя ещё действует.' },
    { brandId: id.Hyundai, model: 'Elantra', vin: 'KMHD841CAMU001111', year: 2021, price: 16900, mileage: 47000, bodyType: 'Седан', fuelType: 'Бензин', transmission: 'Механика', color: 'Синий', status: 'Продан', description: 'Надёжный седан на каждый день.' },
    { brandId: id.Tesla, model: 'Model 3', vin: '5YJ3E1EA7KF001212', year: 2022, price: 34900, mileage: 30000, bodyType: 'Седан', fuelType: 'Электро', transmission: 'Автомат', color: 'Белый', status: 'В наличии', description: 'Long Range, автопилот.' },
    { brandId: id.Tesla, model: 'Model Y', vin: '7SAYGDEE5PF001313', year: 2024, price: 44900, mileage: 3000, bodyType: 'Кроссовер', fuelType: 'Электро', transmission: 'Автомат', color: 'Чёрный', status: 'В наличии', description: 'Практически новый автомобиль.' }
  ]);

  console.log('Начальные данные созданы: 2 пользователя, 5 марок, 13 автомобилей.');
}

module.exports = seed;
