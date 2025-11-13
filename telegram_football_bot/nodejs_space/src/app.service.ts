
import { Injectable } from '@nestjs/common';
import { MonitoringService } from './services/monitoring.service';

@Injectable()
export class AppService {
  constructor(private readonly monitoringService: MonitoringService) {}

  getHello(): string {
    return '⚽ Bot de Telegram para monitoramento de partidas de futebol está rodando!';
  }

  getHealthStatus() {
    return this.monitoringService.getStatus();
  }
}
