import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { MBTIController } from '@/mbti.controller';

@Module({
  imports: [],
  controllers: [AppController, MBTIController],
  providers: [AppService],
})
export class AppModule {}
