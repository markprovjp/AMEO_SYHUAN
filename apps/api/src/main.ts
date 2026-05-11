import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: [process.env.APP_ORIGIN, process.env.ADMIN_ORIGIN].filter(Boolean) as string[],
    credentials: true,
  });
  await app.listen(Number(process.env.PORT ?? 3000));
}

void bootstrap();
