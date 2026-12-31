import { Body, Controller, Get, Post } from '@nestjs/common';
import { AppService } from './app.service.js';
import { ApiTags, ApiBody } from '@nestjs/swagger';

@ApiTags('App-Example')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
  @Post('/example')
  @ApiBody({
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: {
            type: 'number',
            example: 1,
          },
          name: {
            type: 'string',
            example: 'John',
          },
        },
      },
    },
  })
  example(@Body() Body: any): any {
    return this.appService.example(Body);
  }
}
